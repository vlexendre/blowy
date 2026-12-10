import { Body, Controller, Get, HttpCode, Inject, Param, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import {
  Iso,
  type MyPlans,
  type OkZ,
  type PlanAfter,
  PlanAfterBody,
  type PlanDetail,
  type PlanMessage,
  type PlanMessages,
  PlanRecapQuery,
  type PlanRecapResult,
  type PlanSouvenirs,
  PlanMessagesQuery,
  type PlansHome,
  PlansQuery,
  type Places,
  PlacesQuery,
  PlaceProposalBody,
  type PlaceProposal,
  PosePlanBody,
  type PublicPlan,
  type PlanByCode,
  PlansPreviewQuery,
  type PlansPreview,
  SendPlanMessageBody,
  type Tastes,
  TastesBody,
  Uuid,
} from '@blowy/contract';
import type { Locale } from '@blowy/domain';
import { z } from 'zod';
import type { AuthUser } from '../../../integrations/auth/ports';
import { CurrentUser, Public } from '../../../shared/auth.guard';
import { Idempotency } from '../../../shared/idempotency';
import { ReqLocale } from '../../../shared/locale';
import { RateLimit } from '../../../shared/user-rate-limit';
import { ZodPipe } from '../../../shared/zod.pipe';
import { PlanMemories } from '../application/plan-memories';
import { PlansUseCases } from '../application/plans.usecases';

const PlanId = new ZodPipe(Uuid);
const ShareCode = new ZodPipe(z.string().trim().regex(/^[A-Za-z0-9]{6,16}$/));
const SeatKey = new ZodPipe(z.string().regex(/^[A-Za-z0-9_-]{8,40}$/));
type Ok = z.infer<typeof OkZ>;

/** Plans (docs/adr/0001-plans.md §2) : `/v1/plans`. Builds « Plans » seulement (`hasPlans`, vérifié dans les cas d'usage). */
@Controller('v1/plans')
export class PlansController {
  constructor(
    @Inject(PlansUseCases) private readonly plans: PlansUseCases,
    @Inject(Idempotency) private readonly idempotency: Idempotency,
    @Inject(PlanMemories) private readonly memories: PlanMemories,
  ) {}

  @Get()
  @RateLimit('read')
  home(@CurrentUser() user: AuthUser, @Query(new ZodPipe(PlansQuery)) query: PlansQuery, @ReqLocale() locale: Locale): Promise<PlansHome> {
    return this.plans.home(user.userId, query, locale);
  }

  @Post()
  @RateLimit('write')
  pose(@CurrentUser() user: AuthUser, @Body(new ZodPipe(PosePlanBody)) body: PosePlanBody, @ReqLocale() locale: Locale): Promise<PlanDetail> {
    return this.plans.pose(user.userId, body, locale);
  }

  @Get('mine')
  mine(@CurrentUser() user: AuthUser, @ReqLocale() locale: Locale): Promise<MyPlans> {
    return this.plans.mine(user.userId, locale);
  }

  @Get('souvenirs')
  souvenirs(@CurrentUser() user: AuthUser, @ReqLocale() locale: Locale): Promise<PlanSouvenirs> {
    return this.memories.souvenirs(user.userId, locale);
  }

  @Get('recap')
  async recap(@CurrentUser() user: AuthUser, @Query(new ZodPipe(PlanRecapQuery)) q: PlanRecapQuery, @ReqLocale() locale: Locale): Promise<PlanRecapResult> {
    return { recap: await this.memories.recap(user.userId, q.month, locale) };
  }

  /** D10 · Ouvrir un lien partagé dans l'app : déclaré avant `:id`. Limité (on n'essaie pas les codes en masse). */
  @Get('by-code/:code')
  @RateLimit('lookup')
  byCode(@CurrentUser() user: AuthUser, @Param('code', ShareCode) code: string): Promise<PlanByCode> {
    return this.plans.byCode(user.userId, code);
  }

  @Get(':id')
  detail(@CurrentUser() user: AuthUser, @Param('id', PlanId) id: string, @ReqLocale() locale: Locale): Promise<PlanDetail> {
    return this.plans.detail(user.userId, id, locale);
  }

  @Post(':id/join')
  @HttpCode(200)
  @RateLimit('write')
  join(@CurrentUser() user: AuthUser, @Param('id', PlanId) id: string, @ReqLocale() locale: Locale): Promise<PlanDetail> {
    return this.plans.join(user.userId, id, locale);
  }

  @Post(':id/leave')
  @HttpCode(200)
  @RateLimit('write')
  leave(@CurrentUser() user: AuthUser, @Param('id', PlanId) id: string, @ReqLocale() locale: Locale): Promise<PlanDetail> {
    return this.plans.leave(user.userId, id, locale);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  @RateLimit('write')
  cancel(@CurrentUser() user: AuthUser, @Param('id', PlanId) id: string, @ReqLocale() locale: Locale): Promise<PlanDetail> {
    return this.plans.cancel(user.userId, id, locale);
  }

  @Get(':id/messages')
  messages(
    @CurrentUser() user: AuthUser,
    @Param('id', PlanId) id: string,
    @Query(new ZodPipe(PlanMessagesQuery.extend({ before: Iso.datetime({ offset: true }).optional() }))) query: PlanMessagesQuery,
    @ReqLocale() locale: Locale,
  ): Promise<PlanMessages> {
    return this.plans.messages(user.userId, id, query.before ?? null, locale);
  }

  @Post(':id/messages')
  @RateLimit('write')
  send(
    @CurrentUser() user: AuthUser,
    @Param('id', PlanId) id: string,
    @Body(new ZodPipe(SendPlanMessageBody)) body: SendPlanMessageBody,
    @ReqLocale() locale: Locale,
  ): Promise<PlanMessage> {
    // Envoi optimiste : un réessai avec le même `clientId` rend la première réponse, sans écrire deux fois.
    return this.idempotency.once(`plan:${user.userId}:${id}`, body.clientId, () => this.plans.send(user.userId, id, body.body, body.clientId, locale));
  }

  @Post(':id/read')
  @HttpCode(200)
  async read(@CurrentUser() user: AuthUser, @Param('id', PlanId) id: string): Promise<Ok> {
    await this.plans.read(user.userId, id);
    return { ok: true };
  }

  @Get(':id/after')
  after(@CurrentUser() user: AuthUser, @Param('id', PlanId) id: string): Promise<PlanAfter> {
    return this.plans.after(user.userId, id);
  }

  @Post(':id/after')
  @HttpCode(200)
  @RateLimit('write')
  postAfter(@CurrentUser() user: AuthUser, @Param('id', PlanId) id: string, @Body(new ZodPipe(PlanAfterBody)) body: PlanAfterBody): Promise<PlanAfter> {
    return this.plans.postAfter(user.userId, id, body);
  }
}

/** Lieux de la liste (`/v1/places`) et les cinq questions (`/v1/tastes`). */
@Controller('v1')
export class PlacesTastesController {
  constructor(@Inject(PlansUseCases) private readonly plans: PlansUseCases) {}

  @Get('places')
  places(@CurrentUser() user: AuthUser, @Query(new ZodPipe(PlacesQuery)) query: PlacesQuery, @ReqLocale() locale: Locale): Promise<Places> {
    return this.plans.searchPlaces(user.userId, query, locale);
  }

  @Post('places/proposals')
  @HttpCode(200)
  @RateLimit('write')
  propose(@CurrentUser() user: AuthUser, @Body(new ZodPipe(PlaceProposalBody)) body: PlaceProposalBody, @ReqLocale() locale: Locale): Promise<PlaceProposal> {
    return this.plans.proposePlace(user.userId, body, locale);
  }

  @Get('tastes')
  tastes(@CurrentUser() user: AuthUser, @ReqLocale() locale: Locale): Promise<Tastes> {
    return this.plans.tastes(user.userId, locale);
  }

  @Post('tastes')
  @HttpCode(200)
  @RateLimit('write')
  answerTastes(@CurrentUser() user: AuthUser, @Body(new ZodPipe(TastesBody)) body: TastesBody, @ReqLocale() locale: Locale): Promise<Tastes> {
    return this.plans.answerTastes(user.userId, body, locale);
  }
}

/**
 * Image d'un visage d'une tablée (`PlanSeat.avatarUrl`, `PlanCard.faces`) : adresse signée pour une personne et brève,
 * droit recalculé à chaque lecture. Jamais d'adresse du stockage (elle contient l'identifiant de la personne).
 */
@Controller('v1/plans')
export class PlanFacesController {
  constructor(@Inject(PlansUseCases) private readonly plans: PlansUseCases) {}

  @Public()
  @Get(':id/faces/:key')
  async face(
    @Param('id', PlanId) id: string,
    @Param('key', SeatKey) key: string,
    @Query() q: Record<string, unknown>,
    @Res() res: Response,
  ): Promise<void> {
    const file = await this.plans.faceImage(id, key, q);
    res.setHeader('Content-Type', file.contentType);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.setHeader('Referrer-Policy', 'no-referrer');
    // ETag calculé sur la place et l'échéance (jamais sur le contenu : il ne doit rien relier d'un plan à l'autre).
    res.setHeader('ETag', file.etag);
    res.status(200).send(file.bytes);
  }
}

/** Page web d'un plan partagé (`/v1/public/plans/:code`) : ni visage, ni prénom, ni lieu. */
@Controller('v1/public/plans')
export class PublicPlansController {
  constructor(@Inject(PlansUseCases) private readonly plans: PlansUseCases) {}

  /** D8 · Aperçu avant la connexion (V7-Apercu) : déclaré avant `:code` (« preview » a la forme d'un code). */
  @Public()
  @Get('preview')
  @RateLimit('lookup')
  preview(@Query(new ZodPipe(PlansPreviewQuery)) query: PlansPreviewQuery, @ReqLocale() locale: Locale): Promise<PlansPreview> {
    return this.plans.preview(query, locale);
  }

  @Public()
  @Get(':code')
  get(@Param('code', ShareCode) code: string, @ReqLocale() locale: Locale): Promise<PublicPlan> {
    return this.plans.publicPlan(code, locale);
  }
}
