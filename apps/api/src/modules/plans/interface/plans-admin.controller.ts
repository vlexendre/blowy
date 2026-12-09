import { Body, Controller, Get, HttpCode, Inject, Param, Post, Query, UseGuards } from '@nestjs/common';
import { type AdminPlanStats, AdminPlanStatsQuery, type AdminPlanTitles, AdminPlanTitleDecisionBody, AdminPlanTitlesQuery } from '@blowy/contract';
import { PlansAdmin } from '../application/plans-admin';
import { z } from 'zod';
import type { AuthUser } from '../../../integrations/auth/ports';
import { CurrentUser } from '../../../shared/auth.guard';
import { ZodPipe } from '../../../shared/zod.pipe';
import { AdminGuard } from '../../admin/interface/admin.guard';
import type { AuditLogRepository } from '../../admin/ports';
import { AUDIT_LOG } from '../../admin/tokens';
import { PlanModeration } from '../application/plan-moderation';
import { PLAN_CITIES } from '@blowy/domain';

const PlanId = z.string().uuid();
const PAGE = 100;

/**
 * Administration des plans (ADR 0001 §5, 4) : la file « Titres à relire », unique pour les cinq villes, filtrable par
 * ville ; deux gestes, journalisés (`admin_audit_log` : `plan_title_ok`, `plan_title_remove`, visant qui pose).
 */
@Controller('admin/plans')
@UseGuards(AdminGuard)
export class PlansAdminController {
  constructor(
    @Inject(PlanModeration) private readonly moderation: PlanModeration,
    @Inject(AUDIT_LOG) private readonly audit: AuditLogRepository,
    @Inject(PlansAdmin) private readonly plansAdmin: PlansAdmin,
  ) {}

  @Get('stats')
  stats(@Query(new ZodPipe(AdminPlanStatsQuery)) q: z.infer<typeof AdminPlanStatsQuery>): Promise<AdminPlanStats> {
    return this.plansAdmin.stats(q.weeks);
  }

  @Get('titles')
  async titles(@Query(new ZodPipe(AdminPlanTitlesQuery)) q: z.infer<typeof AdminPlanTitlesQuery>): Promise<AdminPlanTitles> {
    const city = q.city && (PLAN_CITIES as readonly string[]).includes(q.city) ? q.city : null;
    const items = await this.moderation.queue(city, PAGE);
    const places = await this.moderation.placesOf(items.map((i) => i.plan.placeId));
    return {
      items: items.map(({ plan, reports }) => ({
        id: plan.id,
        title: plan.title,
        city: places.get(plan.placeId) ?? '',
        zoneId: plan.zoneId,
        startsAt: plan.startsAt,
        status: plan.status,
        risk: plan.titleRisk,
        reports,
        hidden: !!plan.hiddenAt,
        createdAt: plan.createdAt,
      })),
    };
  }

  @Post('titles/:id')
  @HttpCode(200)
  async decide(@CurrentUser() user: AuthUser, @Param('id', new ZodPipe(PlanId)) id: string, @Body(new ZodPipe(AdminPlanTitleDecisionBody)) body: AdminPlanTitleDecisionBody): Promise<{ ok: true }> {
    const email = (user.email ?? '').toLowerCase();
    const { plan, closed } = await this.moderation.decide(id, body.decision, email);
    await this.audit.append({
      at: new Date().toISOString(),
      adminEmail: email,
      action: body.decision === 'ok' ? 'plan_title_ok' : 'plan_title_remove',
      targetUserId: plan.hostId,
      targetName: null,
      reportId: null,
      reason: `${body.decision === 'ok' ? 'Titre de plan validé' : 'Plan retiré'} : « ${plan.title} » (${plan.id})${closed > 0 ? ` ; ${closed} signalement${closed > 1 ? 's' : ''} clos` : ''}`,
      until: null,
    });
    return { ok: true };
  }
}
