/**
 * Minuteur des plans (docs/adr/0001-plans.md §11), idempotent : chaque étape ne prend que les plans dont la date
 * qu'elle pose est encore nulle (ou dont le statut n'a pas encore bougé), et l'écrit à statut égal (si deux minuteurs
 * passent ensemble, un seul gagne).
 * 1. plans `open` à moins de 60 min de leur heure → `expired` ;
 * 2. plans `confirmed` passés de 3 h → `ended` ;
 * 3. lendemain 10 h → `after_notified_at` (la notification « C’était comment ? » arrive avec les notifications des plans) ;
 * 4. lendemain 12 h → messages supprimés, `chat_erased_at`, `took_place` ;
 * 5. ménage : bonjours sans réponse après 7 jours, tournée après 30 jours ; plan dont qui pose a disparu → `cancelled` ;
 *    place d'une personne suspendue → retirée (la tablée est recalculée).
 */
import { Inject, Injectable, Logger } from '@nestjs/common';
import { PLAN_WINDOWS, afterDueAt, chatErasesAt, isActiveSeat, nextPlanStatus, planEndsAt, planExpiresAt } from '@blowy/domain';
import type { TickJob } from '../../tick/tick-job';
import type { PlanRecord } from '../ports';
import { PlanTable } from './plan-table';
import { PlansCore } from './plans-core';

const PAGE = 200;
/** Bonjours sans réponse gardés 7 jours, tournée 30 jours. */
const HELLO_KEEP_DAYS = 7;
const SHOWINGS_KEEP_DAYS = 30;
/** Ressentis « Je n’ai pas pu venir » : ne comptent pas pour dire qu'un plan a eu lieu. */
const TOOK_PLACE_MIN = 2;

@Injectable()
export class PlanJobs implements TickJob {
  private readonly logger = new Logger('PlanJobs');

  constructor(
    @Inject(PlansCore) private readonly core: PlansCore,
    @Inject(PlanTable) private readonly table: PlanTable,
  ) {}

  async runDue(now: Date, deadline?: number): Promise<number> {
    const over = (): boolean => deadline !== undefined && Date.now() > deadline;
    let done = 0;
    const steps: [string, () => Promise<number>][] = [
      ['expirer', () => this.expire(now)],
      ['finir', () => this.end(now)],
      ['lendemain', () => this.afterDue(now)],
      ['effacer le chat', () => this.eraseChats(now)],
      ['sans hôte', () => this.hostless(now)],
      ['places suspendues', () => this.suspendedSeats(now)],
      ['ménage', () => this.cleanup(now)],
    ];
    for (const [name, run] of steps) {
      if (over()) return done;
      try {
        done += await run();
      } catch (err) {
        this.logger.warn(`étape « ${name} » interrompue : ${err instanceof Error ? err.message : 'erreur inconnue'}`);
      }
    }
    return done;
  }

  /** Change le statut par `nextPlanStatus` (passage du minuteur), à statut égal. */
  private async tick(plan: PlanRecord, now: Date): Promise<boolean> {
    const change = nextPlanStatus(plan, { kind: 'tick', now });
    if (!change.changed) return false;
    return this.core.plans.update(plan.id, { status: change.status, endReason: change.endReason, endedAt: now.toISOString() }, plan.status);
  }

  /** 1. Plans non confirmés à moins de 60 min de leur heure. */
  async expire(now: Date): Promise<number> {
    const horizon = new Date(now.getTime() + PLAN_WINDOWS.expireBeforeMinutes * 60_000).toISOString();
    let n = 0;
    for (const p of await this.core.plans.listOpenStartingBefore(horizon, PAGE)) {
      if (Date.parse(planExpiresAt(p.startsAt)) <= now.getTime() && (await this.tick(p, now))) n += 1;
    }
    return n;
  }

  /** 2. Plans confirmés finis (3 h après leur heure). */
  async end(now: Date): Promise<number> {
    const started = new Date(now.getTime() - PLAN_WINDOWS.endAfterMinutes * 60_000).toISOString();
    let n = 0;
    for (const p of await this.core.plans.listConfirmedStartedBefore(started, PAGE)) {
      if (Date.parse(planEndsAt(p.startsAt)) <= now.getTime() && (await this.tick(p, now))) n += 1;
    }
    return n;
  }

  /** 3. Le lendemain à 10 h (heure du lieu) : « C’était comment ? » est dû. */
  async afterDue(now: Date): Promise<number> {
    let n = 0;
    for (const p of await this.core.plans.listAfterPending(now.toISOString(), PAGE)) {
      if (Date.parse(afterDueAt(p.localDay, p.timezone)) > now.getTime()) continue;
      await this.core.plans.update(p.id, { afterNotifiedAt: now.toISOString() });
      n += 1;
    }
    return n;
  }

  /**
   * 4. Le lendemain à 12 h : les messages sont supprimés (pas masqués) ; le plan « a eu lieu » si au moins deux
   * personnes confirmées ont dit autre chose que « Je n’ai pas pu venir ».
   */
  async eraseChats(now: Date): Promise<number> {
    let n = 0;
    for (const p of await this.core.plans.listChatNotErased(now.toISOString(), PAGE)) {
      if (Date.parse(chatErasesAt(p.localDay, p.timezone)) > now.getTime()) continue;
      await this.core.messages.erase(p.id);
      const seats = await this.core.seats.listForPlan(p.id);
      const came = seats.filter((s) => s.confirmedAt !== null && s.feeling !== null && s.feeling !== 'absent').length;
      await this.core.plans.update(p.id, { chatErasedAt: now.toISOString(), tookPlace: p.status === 'ended' ? came >= TOOK_PLACE_MIN : p.status === 'confirmed' ? null : false });
      n += 1;
    }
    return n;
  }

  /** 5a. Qui pose a supprimé son compte : le plan est annulé. */
  async hostless(now: Date): Promise<number> {
    let n = 0;
    for (const p of await this.core.plans.listLiveWithoutHost(PAGE)) {
      const change = nextPlanStatus(p, { kind: 'host_gone' });
      if (change.changed && (await this.core.plans.update(p.id, { status: change.status, endReason: change.endReason, endedAt: now.toISOString() }, p.status))) n += 1;
    }
    return n;
  }

  /**
   * 5b. Une personne suspendue ne garde pas sa place (ADR §6) : sa place passe à `removed` et la tablée est recalculée.
   * Qui pose suspendu : son plan est annulé. Lu dans les plans vivants ; aucune notification vers elle.
   */
  async suspendedSeats(now: Date): Promise<number> {
    const horizon = new Date(now.getTime() + 9 * 86_400_000).toISOString();
    const [open, confirmed] = await Promise.all([this.core.plans.listOpenStartingBefore(horizon, PAGE), this.core.plans.listConfirmedStartedBefore(horizon, PAGE)]);
    const loaded = await this.core.loadMany([...open, ...confirmed]);
    const suspended = await this.core.audience.suspendedAmong(loaded.flatMap((l) => l.seats.filter((s) => isActiveSeat(s.status)).map((s) => s.userId)));
    if (suspended.size === 0) return 0;
    let n = 0;
    for (const l of loaded) {
      for (const seat of l.seats.filter((s) => isActiveSeat(s.status) && suspended.has(s.userId))) {
        if (seat.role === 'host') {
          const change = nextPlanStatus(l.plan, { kind: 'host_gone' });
          if (change.changed) await this.core.plans.update(l.plan.id, { status: change.status, endReason: change.endReason, endedAt: now.toISOString() }, l.plan.status);
        } else await this.table.leave(l, seat.userId, 'removed');
        n += 1;
      }
    }
    return n;
  }

  /** 5c. Ménage : bonjours sans réponse (7 jours), tournée (30 jours). */
  async cleanup(now: Date): Promise<number> {
    const day = 86_400_000;
    const hellos = await this.core.hellos.purgeUnanswered(new Date(now.getTime() - HELLO_KEEP_DAYS * day).toISOString());
    const showings = await this.core.showings.purgeBefore(new Date(now.getTime() - SHOWINGS_KEEP_DAYS * day).toISOString());
    return hellos + showings;
  }
}
