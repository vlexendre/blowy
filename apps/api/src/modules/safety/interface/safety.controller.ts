import { Body, Controller, Delete, Get, Inject, Param, Post } from '@nestjs/common';
import { BlockBody, type Blocked, PlanBlockBody, ReportBody, Uuid } from '@blowy/contract';
import type { z } from 'zod';
import type { AuthUser } from '../../../integrations/auth/ports';
import { CurrentUser } from '../../../shared/auth.guard';
import { RateLimit } from '../../../shared/user-rate-limit';
import { ReqLocale } from '../../../shared/locale';
import type { Locale } from '@blowy/content';
import { ZodPipe } from '../../../shared/zod.pipe';
import { Blocks } from '../application/blocks.usecase';
import { Report } from '../application/report.usecase';
import { PlansUseCases } from '../../plans/application/plans.usecases';

@Controller('v1')
export class SafetyController {
  constructor(
    @Inject(Blocks) private readonly blocks: Blocks,
    @Inject(Report) private readonly report: Report,
    @Inject(PlansUseCases) private readonly plans: PlansUseCases,
  ) {}

  @RateLimit('write')
  @Post('blocks')
  async block(@CurrentUser() user: AuthUser, @Body(new ZodPipe(BlockBody)) body: z.infer<typeof BlockBody>): Promise<{ ok: true }> {
    await this.blocks.block(user.userId, body.userId);
    return { ok: true };
  }

  /** Plans (V7-Securite) : bloquer quelqu'un d'une tablée par la clé de sa place ; son identité n'est jamais rendue. */
  @RateLimit('write')
  @Post('plans/:id/block')
  async blockSeat(@CurrentUser() user: AuthUser, @Param('id', new ZodPipe(Uuid)) planId: string, @Body(new ZodPipe(PlanBlockBody)) body: PlanBlockBody): Promise<{ ok: true }> {
    const target = await this.plans.blockTarget(user.userId, planId, body.seatKey);
    await this.blocks.block(user.userId, target, { planId });
    return { ok: true };
  }

  @Get('blocks')
  async list(@CurrentUser() user: AuthUser, @ReqLocale() locale: Locale): Promise<Blocked[]> {
    return this.blocks.list(user.userId, locale);
  }

  @Delete('blocks/:userId')
  async unblock(@CurrentUser() user: AuthUser, @Param('userId', new ZodPipe(Uuid)) userId: string): Promise<{ ok: true }> {
    await this.blocks.unblock(user.userId, userId);
    return { ok: true };
  }

  @RateLimit('write')
  @Post('reports')
  async create(@CurrentUser() user: AuthUser, @Body(new ZodPipe(ReportBody)) body: z.infer<typeof ReportBody>): Promise<{ ok: true }> {
    await this.report.execute(user.userId, body);
    return { ok: true };
  }
}
