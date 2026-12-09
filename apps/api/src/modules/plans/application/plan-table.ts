/**
 * `PlanTable` (docs/adr/0001-plans.md §3 et §4) : seul endroit qui recalcule la tablée et écrit la confirmation. Il
 * relit le plan et ses places, applique `confirmTable` (domaine), écrit les confirmations à `seats_version` égale (un
 * nouvel essai si la tablée a bougé entre-temps), puis le statut du plan (`nextPlanStatus`), et range les événements du
 * chat. Appelé après chaque arrivée, départ ou retrait ; idempotent (une tablée qui n'a pas bougé n'écrit rien).
 */
import { Inject, Injectable, Logger } from '@nestjs/common';
import { type PlanChatEvent, type PlanStatus, confirmTable, isActiveSeat, isPlanTerminal, nextPlanStatus, tableOf } from '@blowy/domain';
import type { PlanMessageRecord, PlanRecord } from '../ports';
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

@Injectable()
export class PlanTable {
  private readonly logger = new Logger('PlanTable');

  constructor(@Inject(PlansCore) private readonly core: PlansCore) {}

  async settle(planId: string): Promise<TableOutcome | null> {
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const loaded = await this.core.load(planId);
      if (!loaded) return null;
      const { plan } = loaded;
      if (isPlanTerminal(plan.status) || !plan.hostId) return { loaded, newlyConfirmed: [], statusChanged: null };
      const active = tableOf(loaded.seats);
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
      if (decision.newlyConfirmed.length > 0) {
        const written = await this.core.seats.confirm(plan.id, decision.newlyConfirmed, at, plan.seatsVersion);
        if (!written) continue; // la tablée a bougé : relire et recommencer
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
        if (await this.core.plans.update(plan.id, patch, plan.status)) statusChanged = { from: plan.status, to: change.status };
      }
      await this.events(loaded, decision.newlyConfirmed, statusChanged, at);
      const after = (await this.core.load(planId)) ?? loaded;
      return { loaded: after, newlyConfirmed: decision.newlyConfirmed, statusChanged };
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

  /** Une place quitte la table (départ, retrait) : un événement si elle était confirmée, puis la tablée est recalculée. */
  async leave(loaded: LoadedPlan, userId: string, status: 'left' | 'removed'): Promise<TableOutcome | null> {
    const seat = loaded.seats.find((s) => s.userId === userId && isActiveSeat(s.status));
    if (!seat) return this.settle(loaded.plan.id);
    const at = this.core.stamp();
    await this.core.seats.update(loaded.plan.id, userId, { status, leftAt: at });
    if (seat.status === 'confirmed' && status === 'left') {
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
    return this.settle(loaded.plan.id);
  }
}
