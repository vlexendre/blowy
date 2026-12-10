import { Controller, Delete, Get, Inject } from '@nestjs/common';
import type { MeKnown } from '@blowy/contract';
import type { Locale } from '@blowy/domain';
import type { AuthUser } from '../../../integrations/auth/ports';
import { CurrentUser } from '../../../shared/auth.guard';
import { ReqLocale } from '../../../shared/locale';
import { RateLimit } from '../../../shared/user-rate-limit';
import { KnownService } from '../application/known.service';

/** Moi › « Ce que Nino sait de toi » : `GET` · `DELETE /v1/me/known` (repartir de zéro). */
@Controller('v1/me/known')
export class KnownController {
  constructor(@Inject(KnownService) private readonly known: KnownService) {}

  @Get()
  get(@CurrentUser() user: AuthUser, @ReqLocale() locale: Locale): Promise<MeKnown> {
    return this.known.get(user.userId, locale);
  }

  @Delete()
  @RateLimit('write')
  forget(@CurrentUser() user: AuthUser, @ReqLocale() locale: Locale): Promise<MeKnown> {
    return this.known.forget(user.userId, locale);
  }
}
