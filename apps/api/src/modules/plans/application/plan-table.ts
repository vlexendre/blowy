/**
 * `PlanTable` (docs/adr/0001-plans.md §3 et §4) : seul endroit qui recalcule la tablée et écrit la confirmation. Il
 * relit le plan et ses places, applique `confirmTable` (domaine), écrit les confirmations à `seats_version` égale (un
 * nouvel essai si la tablée a bougé entre-temps), puis le statut du plan (`nextPlanStatus`), et range les événements du
 * chat. Appelé après chaque arrivée, départ ou retrait ; idempotent (une tablée qui n'a pas bougé n'écrit rien).
 */
import { Inject, Injectable, Logger } from '@nestjs/common';
import { type PlanChatEvent, type PlanStatus, confirmTable, isActiveSeat, isPlanTerminal, nextPlanStatus, tableOf } from '@blowy/domain';
import type { PlanMessageRecord, PlanRecord } from '../ports';
import { PlanNotices } from './plan-notices';
import { type LoadedPlan, PlansCore } from './plans-core';

/** Essais d'écriture des confirmations quand la tablée bouge pendant le calcul. */
const ATTEMPTS = 4;

export interface TableOutcome {
  loaded: LoadedPlan;
  /** Places confirmées par ce passage. */
  newlyConfirmed: string[];
  /** Le plan vient d'être confirmé (ou de s'arrêter) par ce passage. */
  statusChanged: { from: PlanStatus; to: PlanStatus } | null;
}

/** Qui a fait bouger la tablée (notifications) : personne ne reçoit de push pour son propre geste. */
export interface TableMove {
  actorId?: string;
  /** Vient de s'asseoir (« Quelqu’un s’assoit à ta table » pour qui pose). */
  joinedId?: string;
}

@Injectable()
export class PlanTable {
  private readonly logger = new Logger('PlanTable');

  constructor(
    @Inject(PlansCore) private readonly core: PlansCore,
    @Inject(PlanNotices) private readonly notices: PlanNotices,
  ) {}

  async settle(planId: string, move: TableMove = {}): Promise<TableOutcome | null> {
    // Confirmations écrites par un essai précédent (la tablée a bougé avant le passage de statut) : gardées pour le chat.
    const written: string[] = [];
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const loaded = await this.core.load(planId);
      if (!loaded) return null;
      const { plan } = loaded;
      if (isPlanTerminal(plan.status) || !plan.hostId) return { loaded, newlyConfirmed: [], statusChanged: null };
      const seated = tableOf(loaded.seats);
      // Une personne suspendue ne compte pas : sa place est retirée (un nouvel essai relit la tablée).
      const suspended = await this.core.audience.suspendedAmong(seated.filter((s) => s.role !== 'host').map((s) => s.userId));
      if (suspended.size > 0) {
        for (const id of suspended) await this.core.seats.update(plan.id, id, { status: 'removed', leftAt: this.core.stamp() });
        continue;
      }
      const active = seated;
      const profiles = await this.core.profiles.findByIds(active.map((s) => s.userId));
      const genderOf = new Map(profiles.map((p) => [p.id, p.gender]));
      // Une place sans profil (compte en cours de suppression) ne compte pas.
      const decision = confirmTable({
        hostId: plan.hostId,
        minTable: plan.minTable,
        seats: active.flatMap((s) => {
          const gender = genderOf.get(s.userId);
          return gender ? [{ userId: s.userId, gender, confirmed: s.status === 'confirmed' }] : [];
        }),
      });
      const at = this.core.stamp();
      let version = plan.seatsVersion;
      if (decision.newlyConfirmed.length > 0) {
        if (!(await this.core.seats.confirm(plan.id, decision.newlyConfirmed, at, version))) continue; // la tablée a bougé : relire et recommencer
        written.push(...decision.newlyConfirmed);
        version += 1;
      }
      const change = nextPlanStatus(plan, {
        kind: 'table',
        confirmable: decision.confirmed.length > 0,
        confirmedActive: decision.confirmed.length,
        now: this.core.now(),
      });
      let statusChanged: TableOutcome['statusChanged'] = null;
      if (change.changed) {
        const patch: Partial<PlanRecord> = { status: change.status, endReason: change.endReason };
        if (change.status === 'confirmed') patch.confirmedAt = at;
        if (isPlanTerminal(change.status)) patch.endedAt = at;
        // Le statut ne s'écrit que sur la tablée lue (même version) : sinon, relire et recommencer.
        if (!(await this.core.plans.update(plan.id, patch, plan.status, version))) continue;
        statusChanged = { from: plan.status, to: change.status };
      }
      await this.events(loaded, written, statusChanged, at);
      const after = (await this.core.load(planId)) ?? loaded;
      await this.notify(after, written, statusChanged, change.changed ? change.endReason : null, move);
      return { loaded: after, newlyConfirmed: written, statusChanged };
    }
    this.logger.warn(`tablée ${planId} : la confirmation n'a pas pu s'écrire (la tablée bougeait)`);
    const loaded = await this.core.load(planId);
    return loaded ? { loaded, newlyConfirmed: [], statusChanged: null } : null;
  }

  /**
   * Événements du chat (lus par les seules places confirmées) : la tablée confirmée et la question du minimoa pour
   * briser la glace ; ensuite, chaque arrivée confirmée. Les variables (prénom, minimoa) s'écrivent à la lecture.
   */
  private async events(loaded: LoadedPlan, newly: readonly string[], changed: TableOutcome['statusChanged'], at: string): Promise<void> {
    const { plan } = loaded;
    const out: PlanMessageRecord[] = [];
    const event = (e: PlanChatEvent, authorKind: PlanMessageRecord['authorKind'], vars: PlanMessageRecord['eventVars']): PlanMessageRecord => ({
      id: this.core.ids.uuid(),
      planId: plan.id,
      authorKind,
      authorId: null,
      kind: 'event',
      body: null,
      event: e,
      eventVars: vars,
      createdAt: at,
    });
    if (changed?.to === 'confirmed') {
      const hostPet = plan.hostId ? await this.core.pets.findByOwner(plan.hostId) : null;
      out.push(event('confirmed', 'system', {}));
      if (hostPet) out.push(event('icebreaker', 'pet', { minimoa: hostPet.name }));
    } else if (plan.status === 'confirmed' && newly.length > 0) {
      const people = await this.core.profiles.findByIds(newly);
      for (const p of people) out.push(event('seat_joined', 'system', { name: p.displayName }));
    }
    if (out.length > 0) await this.core.messages.add(out);
  }

  /** Notifications d'un passage (jamais bloquantes : le `Notifier` ne lève pas). */
  private async notify(after: LoadedPlan, written: readonly string[], changed: TableOutcome['statusChanged'], reason: PlanRecord['endReason'], move: TableMove): Promise<void> {
    if (changed && isPlanTerminal(changed.to)) return this.notices.ended(after.plan, changed.to, reason, after.seats, move.actorId ?? null);
    await this.notices.tableSettled(after.plan, written, move.actorId ?? null, move.joinedId ?? null);
  }

  /** Une place quitte la table (départ, retrait) : un événement si elle était confirmée, puis la tablée est recalculée. */
  async leave(loaded: LoadedPlan, userId: string, status: 'left' | 'removed'): Promise<TableOutcome | null> {
    const seat = loaded.seats.find((s) => s.userId === userId && isActiveSeat(s.status));
    if (!seat) return this.settle(loaded.plan.id, { actorId: userId });
    const at = this.core.stamp();
    const left = await this.core.seats.update(loaded.plan.id, userId, { status, leftAt: at });
    // « X quitte la table » seulement si ce départ a vraiment eu lieu (pas un second appel concurrent).
    if (left && seat.status === 'confirmed' && status === 'left') {
      const profile = await this.core.profiles.findById(userId);
      await this.core.messages.add([
        {
          id: this.core.ids.uuid(),
          planId: loaded.plan.id,
          authorKind: 'system',
          authorId: null,
          kind: 'event',
          body: null,
          event: 'seat_left',
          eventVars: { name: profile?.displayName ?? '' },
          createdAt: at,
        },
      ]);
    }
    return this.settle(loaded.plan.id, { actorId: userId });
  }
}
