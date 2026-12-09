import { Body, Controller, Get, HttpCode, Inject, Post } from '@nestjs/common';
import { type DailySeance, SeanceAnswersBody, type SeanceResult } from '@blowy/contract';
import type { Locale } from '@blowy/domain';
import type { AuthUser } from '../../../integrations/auth/ports';
import { CurrentUser } from '../../../shared/auth.guard';
import { ClientApp, type ClientAppInfo } from '../../../shared/client-app';
import { ReqLocale } from '../../../shared/locale';
import { RateLimit } from '../../../shared/user-rate-limit';
import { ZodPipe } from '../../../shared/zod.pipe';
import { SeanceService } from '../application/seance.service';

/** La séance du jour commune (Correction C2) : `/v1/seance`. Builds « Plans » seulement ; les anciennes gardent `/v1/chemin`. */
@Controller('v1/seance')
export class SeanceController {
  constructor(@Inject(SeanceService) private readonly seance: SeanceService) {}

  @Get()
  get(@CurrentUser() user: AuthUser, @ReqLocale() locale: Locale, @ClientApp() client: ClientAppInfo): Promise<DailySeance> {
    return this.seance.get(user.userId, locale, client);
  }

  @Post('reponses')
  @HttpCode(200)
  @RateLimit('write')
  answer(
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(SeanceAnswersBody)) body: SeanceAnswersBody,
    @ReqLocale() locale: Locale,
    @ClientApp() client: ClientAppInfo,
  ): Promise<SeanceResult> {
    return this.seance.answer(user.userId, body, locale, client);
  }
}
