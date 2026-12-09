/**
 * Souvenirs (`V7-Souvenir`) et « Le mois du quartier » (`V7-Recap`), maquette §3.10 et §3.11. Builds « Plans ».
 * - Un souvenir : un plan qui a eu lieu (`ended`), où ma place était confirmée. Partageable : ni prénom, ni visage, ni
 *   lieu ; les minimoas des autres places par leur espèce seule, et seulement ceux des personnes que je vois encore
 *   (Audience, usage `table`) ; liens nés de ce plan et encore ouverts entre nous (Audience, usage `group`).
 * - Le mois du quartier : chiffres de ma zone (plans du mois, part « où l'on mange », titre relu le plus suivi),
 *   jamais une personne ; rien sous 20 plans. Ma ligne : mes plans vécus, les personnes croisées (distinctes), les
 *   liens restés.
 */
import { Inject, Injectable, Logger } from '@nestjs/common';
import { plansText, zoneLabel } from '@blowy/content';
import type { PlanRecap, PlanSouvenir, PlanSouvenirs } from '@blowy/contract';
import { type Day, type Locale, monthDays, previousMonth, recapMonthAllowed, zoneRecap } from '@blowy/domain';
import { DomainError } from '../../../shared/errors';
import { LINKS } from '../../../shared/tokens';
import type { LinksRepository } from '../../links/ports';
import { PlanPresenter, speciesOnly } from '../interface/plan.presenter';
import type { PlanRecord, PlanSeatRecord } from '../ports';
import { PlansCore } from './plans-core';

const SOUVENIRS_MAX = 30;
const RECAP_SCAN = 5000;
/** Titre du mois : candidats relus par lots (visibilité), au plus `TITLE_SCAN`. */
const TITLE_BATCH = 25;
const TITLE_SCAN = 200;

@Injectable()
export class PlanMemories {
  private readonly logger = new Logger(PlanMemories.name);
  constructor(
    @Inject(PlansCore) private readonly core: PlansCore,
    @Inject(PlanPresenter) private readonly presenter: PlanPresenter,
    @Inject(LINKS) private readonly links: LinksRepository,
  ) {}

  /** Plans vécus par `userId` (place confirmée, plan fini), du plus récent au plus ancien. */
  private async lived(userId: string): Promise<{ plan: PlanRecord; seats: PlanSeatRecord[] }[]> {
    const mine = (await this.core.seats.listForUser(userId, ['confirmed'])).filter((s) => s.confirmedAt !== null);
    const plans = (await this.core.plans.findMany([...new Set(mine.map((s) => s.planId))])).filter((p) => p.status === 'ended' && !p.reviewWorld && p.titleReview !== 'removed');
    const seats = await this.core.seats.listForPlans(plans.map((p) => p.id));
    return plans
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt))
      .map((plan) => ({ plan, seats: seats.filter((s) => s.planId === plan.id && s.status === 'confirmed') }));
  }

  /** Liens ouverts entre moi et une personne que je vois encore, nés de chaque plan. */
  private async linksByPlan(userId: string): Promise<Map<string, number>> {
    const mine = (await this.links.listForUsers([userId])).filter((l) => l.originPlanId && l.status !== 'archived');
    const others = mine.map((l) => (l.userA === userId ? l.userB : l.userA));
    const visible = await this.core.audience.visibleIds(userId, others, 'group');
    const out = new Map<string, number>();
    mine.forEach((l, i) => {
      if (visible.has(others[i]!)) out.set(l.originPlanId!, (out.get(l.originPlanId!) ?? 0) + 1);
    });
    return out;
  }

  async souvenirs(userId: string, locale: Locale): Promise<PlanSouvenirs> {
    this.core.assertPlansBuild();
    await this.core.viewer(userId);
    const lived = (await this.lived(userId)).slice(0, SOUVENIRS_MAX);
    const others = [...new Set(lived.flatMap((l) => l.seats.map((s) => s.userId)).filter((id) => id !== userId))];
    const [visible, ctx, links, places, myPet] = await Promise.all([
      this.core.audience.visibleIds(userId, others, 'table'),
      this.presenter.context([userId, ...others]),
      this.linksByPlan(userId),
      this.core.places.findMany([...new Set(lived.map((l) => l.plan.placeId))]),
      this.core.pets.findByOwner(userId),
    ]);
    const kindOf = new Map(places.map((p) => [p.id, p.kind]));
    const t = plansText.in(locale);
    const items = lived.flatMap(({ plan, seats }): PlanSouvenir[] => {
      const kind = kindOf.get(plan.placeId);
      if (!kind) return [];
      const pets = seats.flatMap((s) => {
        if (s.userId !== userId && !visible.has(s.userId)) return [];
        const pet = ctx.pets.get(s.userId);
        return pet ? [s.userId === userId ? pet : speciesOnly(pet)] : [];
      });
      // « Inconnus » : les autres personnes de la tablée que je vois encore (ni moi, ni une place cachée par l'Audience).
      const strangers = seats.filter((s) => s.userId !== userId && visible.has(s.userId)).length;
      return [{ planId: plan.id, localDay: plan.localDay, title: plan.title, kind, table: seats.length, pets, line: t.souvenir(strangers, myPet?.name ?? 'Nino'), links: links.get(plan.id) ?? 0 }];
    });
    return { items };
  }

  async recap(userId: string, month: string | undefined, locale: Locale): Promise<PlanRecap | null> {
    this.core.assertPlansBuild();
    const viewer = await this.core.viewer(userId);
    const today: Day = this.core.today();
    const m = month ?? previousMonth(today);
    if (!recapMonthAllowed(m, today)) throw new DomainError('invalid');
    if (!viewer.zone) return null;
    const { from, to } = monthDays(m);
    const plans = await this.core.plans.listByZoneDays(viewer.zone.id, from, to, RECAP_SCAN);
    const [seats, places] = await Promise.all([this.core.seats.listForPlans(plans.map((p) => p.id)), this.core.places.findMany([...new Set(plans.map((p) => p.placeId))])]);
    const kindOf = new Map(places.map((p) => [p.id, p.kind]));
    if (plans.length >= RECAP_SCAN) this.logger.warn(`Mois du quartier ${viewer.zone.id} ${m} : plafond de lecture atteint (${RECAP_SCAN} plans), chiffres partiels.`);
    const tableOf = new Map<string, number>();
    for (const s of seats) if (s.confirmedAt !== null) tableOf.set(s.planId, (tableOf.get(s.planId) ?? 0) + 1);
    // Titre du mois (revue globale I4) : seulement un titre relu par l'équipe, d'un plan que je peux voir (Audience :
    // blocages, qui pose suspendu ou supprimé…), ni « Entre filles » (il dirait le sexe des personnes) ni sans qui pose.
    // Les candidats sont lus dans l'ordre du domaine, par lots : le premier visible l'emporte.
    const candidates = plans
      .filter((p) => kindOf.has(p.placeId) && p.titleReview === 'ok' && !p.womenOnly && p.hostId !== null && !p.hiddenAt)
      .sort((a, b) => (tableOf.get(b.id) ?? 0) - (tableOf.get(a.id) ?? 0) || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    let chosen: string | null = null;
    for (let i = 0; i < candidates.length && chosen === null && i < TITLE_SCAN; i += TITLE_BATCH) {
      const visible = new Set((await this.core.visible(viewer.profile, await this.core.loadMany(candidates.slice(i, i + TITLE_BATCH)))).map((l) => l.plan.id));
      chosen = candidates.slice(i, i + TITLE_BATCH).find((p) => visible.has(p.id))?.id ?? null;
    }
    const recap = zoneRecap(
      plans.flatMap((p) => {
        const kind = kindOf.get(p.placeId);
        return kind ? [{ id: p.id, kind, title: p.title, titleOk: p.id === chosen, table: tableOf.get(p.id) ?? 0, createdAt: p.createdAt }] : [];
      }),
    );
    if (!recap) return null;
    const mine = (await this.lived(userId)).filter((l) => l.plan.localDay >= from && l.plan.localDay <= to);
    const met = new Set(mine.flatMap((l) => l.seats.map((s) => s.userId)).filter((id) => id !== userId));
    const links = await this.linksByPlan(userId);
    const label = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(new Date(`${from}T12:00:00Z`));
    return {
      month: m,
      monthLabel: label,
      zone: { id: viewer.zone.id, name: zoneLabel(viewer.zone, locale) },
      posed: recap.posed,
      eatShare: recap.eatShare,
      titleOfMonth: recap.titleOfMonth,
      me: { plans: mine.length, strangers: met.size, stayed: mine.reduce((n, l) => n + (links.get(l.plan.id) ?? 0), 0) },
    };
  }
}
