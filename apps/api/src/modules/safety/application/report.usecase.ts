import { Inject, Injectable } from '@nestjs/common';
import type { ReportBody } from '@blowy/contract';
import { DomainError, errorText } from '../../../shared/errors';
import { LINKS, PROFILES } from '../../../shared/tokens';
import type { LinksRepository } from '../../links/ports';
import type { ProfilesRepository } from '../../me/ports';
import { ContentFilter } from '../../moderation/content-filter';
import { ReportDesk } from '../../moderation/report-desk';
import { PlanModeration } from '../../plans/application/plan-moderation';
import { PlansUseCases } from '../../plans/application/plans.usecases';

/**
 * Signalement par une personne. Il passe par le bureau des signalements (`ReportDesk`) : priorité, escalade,
 * suspension automatique dans les cas prévus, alerte de l'équipe. La note n'est jamais refusée par le filtre : elle
 * sert seulement à la priorité (une menace ou un mineur décrits dans la note rendent le signalement urgent).
 */
@Injectable()
export class Report {
  constructor(
    @Inject(PROFILES) private readonly profiles: ProfilesRepository,
    @Inject(LINKS) private readonly links: LinksRepository,
    @Inject(ReportDesk) private readonly desk: ReportDesk,
    @Inject(ContentFilter) private readonly filter: ContentFilter,
    @Inject(PlansUseCases) private readonly plans: PlansUseCases,
    @Inject(PlanModeration) private readonly planModeration: PlanModeration,
  ) {}

  async execute(userId: string, body: ReportBody): Promise<void> {
    // Plans (ADR 0001 §5–§6) : la personne visée peut être résolue par le serveur (qui pose, une place, un message),
    // sans que l'app connaisse son identité.
    const plan = body.planId
      ? await this.plans.reportTarget(userId, { planId: body.planId, userId: body.userId, seatKey: body.seatKey, planMessageId: body.planMessageId })
      : null;
    if (body.planMessageId && !body.planId) throw new DomainError('invalid');
    const targetId = plan?.targetUser ?? body.userId;
    if (!targetId) throw new DomainError('invalid');
    if (targetId === userId) throw new DomainError('invalid');
    const [target, me] = await Promise.all([this.profiles.findById(targetId), this.profiles.findById(userId)]);
    if (!target) throw new DomainError('not_found', errorText('personNotFound'));
    if (body.messageId && !body.linkId) throw new DomainError('invalid');
    if (body.linkId) {
      const link = await this.links.findById(body.linkId);
      const members = link ? [link.userA, link.userB] : [];
      if (!members.includes(userId) || !members.includes(targetId)) throw new DomainError('not_found', errorText('linkNotFound'));
    }
    const details = body.details ? body.details : null;
    const note = this.filter.noteCategory(details, me?.locale ?? 'fr');
    await this.desk.file({
      reporter: userId,
      targetUser: targetId,
      linkId: body.linkId ?? null,
      messageId: body.messageId ?? null,
      planId: plan?.planId ?? null,
      planMessageId: plan ? (body.planMessageId ?? null) : null,
      reason: body.reason,
      details,
      source: 'person',
      category: note.category,
    });
    // Deux personnes distinctes (titre, lieu) : le plan est masqué en attendant la relecture (ADR §5).
    if (plan) await this.planModeration.afterReport(plan.planId);
  }
}
