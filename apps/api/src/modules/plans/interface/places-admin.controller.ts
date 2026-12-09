import { Body, Controller, Get, HttpCode, Inject, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { type AdminPlace, AdminPlaceEditBody, AdminPlaceReviewBody, type AdminPlaces, AdminPlacesQuery } from '@blowy/contract';
import { z } from 'zod';
import type { AuthUser } from '../../../integrations/auth/ports';
import { CurrentUser } from '../../../shared/auth.guard';
import { ZodPipe } from '../../../shared/zod.pipe';
import { AdminGuard } from '../../admin/interface/admin.guard';
import { PlansAdmin } from '../application/plans-admin';

const PlaceId = z.string().uuid();

/** Administration des lieux (ADR 0001 §7) : par ville ; valider (« lieu public » confirmé), refuser, corriger. */
@Controller('admin/places')
@UseGuards(AdminGuard)
export class PlacesAdminController {
  constructor(@Inject(PlansAdmin) private readonly admin: PlansAdmin) {}

  @Get()
  list(@Query(new ZodPipe(AdminPlacesQuery)) q: AdminPlacesQuery): Promise<AdminPlaces> {
    return this.admin.places(q);
  }

  @Post('review')
  @HttpCode(200)
  async review(@CurrentUser() user: AuthUser, @Body(new ZodPipe(AdminPlaceReviewBody)) body: AdminPlaceReviewBody): Promise<{ ok: true; changed: number }> {
    return { ok: true, changed: await this.admin.review(body, (user.email ?? '').toLowerCase()) };
  }

  @Patch(':id')
  edit(@CurrentUser() user: AuthUser, @Param('id', new ZodPipe(PlaceId)) id: string, @Body(new ZodPipe(AdminPlaceEditBody)) body: AdminPlaceEditBody): Promise<AdminPlace> {
    return this.admin.edit(id, body, (user.email ?? '').toLowerCase());
  }
}
