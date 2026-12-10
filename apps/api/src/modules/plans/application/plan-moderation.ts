/**
 * Modération des plans après coup (docs/adr/0001-plans.md §5, 3 à 5) :
 * - relecture du titre par l'IA, en arrière-plan après la pose : grave → plan retiré et signalement automatique
 *   (`ReportDesk`) ; doute → `title_risk` monte ; pas de verdict → le titre reste dans la file ;
 * - deux personnes distinctes signalent le titre ou le lieu → plan masqué (`hidden_at`) en attendant la relecture ;
 *   qui pose et les places actives le voient toujours ;
 * - file « Titres à relire » de l'administration : « C’est bon » (visible, titre `ok`) ou « Retirer » (plan `removed`,
 *   chaque place prévenue par `plan_ended_early`, motif `moderation`).
 */
import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  PLAN_HIDE_REASONS,
  PLAN_HIDE_REPORTERS,
  PLAN_TITLE_DOUBT_RISK,
  isPlanTerminal,
  nextPlanStatus,
  planTitleReportCategory,
} from '@blowy/domain';
import { Background } from '../../../shared/background';
import { DomainError } from '../../../shared/errors';
import { REPORTS } from '../../../shared/tokens';
import { ReportDesk } from '../../moderation/report-desk';
import type { ReportsRepository } from '../../safety/ports';
import type { ModerationRepository } from '../../admin/ports';
import { MODERATION } from '../../admin/tokens';
import type { PlanRecord, PlanTitleReviewer } from '../ports';
import { PLAN_TITLE_REVIEWER } from '../tokens';
import { PlanNotices } from './plan-notices';
import { PlansCore } from './plans-core';

/** Ce que la file montre d'un plan à relire. */
export interface TitleQueueItem {
  plan: PlanRecord;
  reports: number;
}

@Injectable()
export class PlanModeration {
  private readonly logger = new Logger('PlanModeration');

  constructor(
    @Inject(PlansCore) private readonly core: PlansCore,
    @Inject(PlanNotices) private readonly notices: PlanNotices,
    @Inject(ReportDesk) private readonly desk: ReportDesk,
    @Inject(REPORTS) private readonly reports: ReportsRepository,
    @Inject(PLAN_TITLE_REVIEWER) private readonly reviewer: PlanTitleReviewer,
    @Inject(Background) private readonly background: Background,
    @Inject(MODERATION) private readonly reportsAdmin: ModerationRepository,
  ) {}

  /** Après la pose : la relecture part en arrière-plan (la pose ne l'attend jamais). */
  afterPose(planId: string): void {
    this.background.run('relecture du titre d’un plan', () => this.reviewTitle(planId));
  }

  /** Relecture du titre par l'IA (idempotente : un titre déjà relu par l'équipe ne bouge plus). */
  async reviewTitle(planId: string): Promise<void> {
    const plan = await this.core.plans.find(planId);
    if (!plan || plan.titleReview !== 'pending' || isPlanTerminal(plan.status) || !plan.hostId) return;
    const host = await this.core.profiles.findById(plan.hostId);
    const verdict = await this.reviewer.review({ userId: plan.hostId, title: plan.title, locale: host?.locale ?? 'fr' });
    if (!verdict || verdict.verdict === 'ok') return;
    if (verdict.verdict === 'doubt') {
      if (plan.titleRisk < PLAN_TITLE_DOUBT_RISK) await this.core.plans.update(planId, { titleRisk: PLAN_TITLE_DOUBT_RISK });
      return;
    }
    await this.desk.file({
      reporter: null,
      targetUser: plan.hostId,
      planId,
      reason: 'titre',
      details: `Titre d’un plan retiré par l’IA (${verdict.label}).`,
      source: 'filter',
      category: planTitleReportCategory(verdict.label),
    });
    await this.remove(planId, 'ia');
  }

  /** Après un signalement d'un plan : deux personnes distinctes (titre, lieu) → masqué en attendant la relecture. */
  async afterReport(planId: string): Promise<void> {
    const plan = await this.core.plans.find(planId);
    if (!plan || plan.hiddenAt || isPlanTerminal(plan.status)) return;
    // Après un « C’est bon », seuls les nouveaux signalements comptent.
    const since = plan.titleReview === 'ok' ? plan.titleReviewedAt : null;
    if ((await this.reports.openPlanReporters(planId, PLAN_HIDE_REASONS, since)) < PLAN_HIDE_REPORTERS) return;
    await this.core.plans.update(planId, { hiddenAt: this.core.stamp(), titleReview: 'pending' });
  }

  /** « Retirer » (équipe ou IA) : plan `removed`, titre retiré, chaque place prévenue. Rend faux s'il l'était déjà. */
  async remove(planId: string, by: string): Promise<boolean> {
    const loaded = await this.core.load(planId);
    if (!loaded) throw new DomainError('not_found');
    const at = this.core.stamp();
    await this.core.plans.update(planId, { titleReview: 'removed', titleReviewedAt: at, titleReviewedBy: by, hiddenAt: null });
    const change = nextPlanStatus(loaded.plan, { kind: 'moderation' });
    if (!change.changed) return false;
    if (!(await this.core.plans.update(planId, { status: change.status, endReason: change.endReason, endedAt: at }, loaded.plan.status))) return false;
    await this.notices.ended(loaded.plan, change.status, change.endReason, loaded.seats, null);
    this.logger.log(`plan ${planId} retiré (${by})`);
    return true;
  }

  /** « C’est bon » : le titre est validé, le plan redevient visible. */
  async approve(planId: string, by: string): Promise<void> {
    const plan = await this.core.plans.find(planId);
    if (!plan) throw new DomainError('not_found');
    if (plan.status === 'removed') throw new DomainError('conflict');
    await this.core.plans.update(planId, { titleReview: 'ok', titleReviewedAt: this.core.stamp(), titleReviewedBy: by, hiddenAt: null });
  }

  /**
   * Geste de l'équipe : le plan validé ou retiré, puis ses signalements ouverts clos avec la même résolution (le motif
   * est consigné au journal). Rend le plan tel qu'il était et le nombre de signalements clos.
   */
  async decide(planId: string, decision: 'ok' | 'remove', by: string): Promise<{ plan: PlanRecord; closed: number }> {
    const plan = await this.core.plans.find(planId);
    if (!plan) throw new DomainError('not_found');
    if (decision === 'ok') await this.approve(planId, by);
    else await this.remove(planId, by);
    // Seuls les signalements du titre ou du lieu visant qui pose : le reste (harcèlement, mineur…) reste à traiter.
    const closed = plan.hostId
      ? await this.reportsAdmin.resolvePlan({ planId, hostId: plan.hostId, reasons: PLAN_HIDE_REASONS, at: this.core.stamp(), by, resolution: decision === 'ok' ? 'plan_title_ok' : 'plan_title_remove' })
      : 0;
    return { plan, closed };
  }

  /** Ville de chaque lieu (file de relecture). */
  async placesOf(placeIds: readonly string[]): Promise<Map<string, string>> {
    const places = await this.core.places.findMany([...new Set(placeIds)]);
    return new Map(places.map((p) => [p.id, p.city]));
  }

  /** La file « Titres à relire » : masqués d'abord, puis les plus risqués, puis les plus anciens ; une ville au choix. */
  async queue(city: string | null, limit: number): Promise<TitleQueueItem[]> {
    const plans = await this.core.plans.titleQueue(city ? limit * 5 : limit);
    const places = await this.core.places.findMany([...new Set(plans.map((p) => p.placeId))]);
    const cityOf = new Map(places.map((p) => [p.id, p.city]));
    const kept = (city ? plans.filter((p) => cityOf.get(p.placeId) === city) : plans).slice(0, limit);
    const counts = await this.reports.openCountsForPlans(kept.map((p) => p.id), PLAN_HIDE_REASONS);
    return kept.map((plan) => ({ plan, reports: counts.get(plan.id) ?? 0 }));
  }
}
