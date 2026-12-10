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
 * 6. alerte de l'équipe : plus de 20 titres à relire, ou un titre qui attend depuis plus de 2 h (`PlanTitleAlerts`) ;
 * 7. conservation : plans supprimés 24 mois après leur jour (`purgeOld`), et dès qu'ils n'ont plus ni qui pose ni aucune
 *    place (`purgeOrphans` : jamais au-delà du dernier compte de la tablée).
 */
import { Inject, Injectable, Logger } from '@nestjs/common';
import { PLAN_KEEP_DAYS, PLAN_WINDOWS, addDays, afterDueAt, chatErasesAt, dayOf, nextPlanStatus, planEndsAt, planExpiresAt } from '@blowy/domain';
import type { TickJob } from '../../tick/tick-job';
import type { PlanRecord } from '../ports';
import type { SuspensionsRepository } from '../../admin/ports';
import { SUSPENSIONS } from '../../admin/tokens';
import { PlanExits } from './plan-exits';
import { PlanNotices } from './plan-notices';
import { PlanTitleAlerts } from './plan-title-alerts';
import { PlansCore } from './plans-core';

const PAGE = 200;
/** Bonjours sans réponse gardés 7 jours, tournée 30 jours. */
const HELLO_KEEP_DAYS = 7;
const SHOWINGS_KEEP_DAYS = 30;
/** Ressentis « Je n’ai pas pu venir » : ne comptent pas pour dire qu'un plan a eu lieu. */
const TOOK_PLACE_MIN = 2;
/** Suspensions relues par le filet de sécurité du minuteur. */
const SUSPENSION_SWEEP_HOURS = 48;

@Injectable()
export class PlanJobs implements TickJob {
  private readonly logger = new Logger('PlanJobs');

  constructor(
    @Inject(PlansCore) private readonly core: PlansCore,
    @Inject(PlanExits) private readonly exits: PlanExits,
    @Inject(SUSPENSIONS) private readonly suspensions: SuspensionsRepository,
    @Inject(PlanNotices) private readonly notices: PlanNotices,
    @Inject(PlanTitleAlerts) private readonly titleAlerts: PlanTitleAlerts,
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
      ['places suspendues', () => this.suspendedSeats(now, deadline)],
      ['ménage', () => this.cleanup(now)],
      ['alerte des titres à relire', () => this.titleAlerts.runDue(now)],
      ['conservation (24 mois)', () => this.purgeOld(now)],
      ['conservation (tablée disparue)', () => this.core.plans.purgeOrphans(PAGE)],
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
    if (!(await this.core.plans.update(plan.id, { status: change.status, endReason: change.endReason, endedAt: now.toISOString() }, plan.status))) return false;
    // « Pas assez de monde » : chaque place encore active est prévenue (un plan fini ne prévient personne).
    await this.notices.ended(plan, change.status, change.endReason, await this.core.seats.listForPlan(plan.id), null);
    return true;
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
      // Posé seulement s'il est encore nul : deux minuteurs n'envoient pas deux fois « C’était comment ? ».
      if (!(await this.core.plans.markAfterNotified(p.id, now.toISOString()))) continue;
      await this.notices.after(p.id, await this.core.seats.listForPlan(p.id));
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
      if (change.changed && (await this.core.plans.update(p.id, { status: change.status, endReason: change.endReason, endedAt: now.toISOString() }, p.status))) {
        await this.notices.ended(p, change.status, change.endReason, await this.core.seats.listForPlan(p.id), null);
        n += 1;
      }
    }
    return n;
  }

  /**
   * 5b. Filet de sécurité des suspensions (ADR §6) : la suspension elle-même retire déjà les places (`PlanExits`, appelé
   * par l'administration et par `ReportDesk`). Ici, seulement les suspensions récentes (48 h), par pages à curseur
   * stable (`since|userId`), dans le temps donné ; leurs places restantes sont retirées, leurs plans annulés.
   */
  async suspendedSeats(now: Date, deadline?: number): Promise<number> {
    const recent = now.getTime() - SUSPENSION_SWEEP_HOURS * 3_600_000;
    let cursor: string | null = null;
    let n = 0;
    for (;;) {
      const page = await this.suspensions.listActive(now.toISOString(), cursor, PAGE);
      for (const s of page) {
        if (Date.parse(s.since) < recent) return n;
        if (deadline !== undefined && Date.now() > deadline) return n;
        if ((await this.core.seats.listForUser(s.userId, ['pending', 'confirmed'])).length > 0) n += await this.exits.onSuspended(s.userId);
      }
      const last = page[page.length - 1];
      if (page.length < PAGE || !last) return n;
      cursor = `${last.since}|${last.userId}`;
    }
  }

  /**
   * 7. Conservation (ADR §11, politique de confidentialité) : un plan, son titre, ses places, ses bonjours et sa tournée
   * sont supprimés 24 mois après son jour (les liens nés du plan restent, sans leur origine).
   */
  async purgeOld(now: Date): Promise<number> {
    return this.core.plans.purgeBefore(addDays(dayOf(now), -PLAN_KEEP_DAYS), PAGE);
  }

  /** 5c. Ménage : bonjours sans réponse (7 jours), tournée (30 jours). */
  async cleanup(now: Date): Promise<number> {
    const day = 86_400_000;
    const hellos = await this.core.hellos.purgeUnanswered(new Date(now.getTime() - HELLO_KEEP_DAYS * day).toISOString());
    const showings = await this.core.showings.purgeBefore(new Date(now.getTime() - SHOWINGS_KEEP_DAYS * day).toISOString());
    return hellos + showings;
  }
}
