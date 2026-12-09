import { Inject, Injectable } from '@nestjs/common';
import type { UpdateMeBody } from '@blowy/contract';
import { DomainError } from '../../../shared/errors';
import type { Clock } from '../../../shared/clock';
import { CLOCK, PROFILES } from '../../../shared/tokens';
import type { ProfilePatch, ProfilesRepository } from '../ports';
import { ContentFilter } from '../../moderation/content-filter';

@Injectable()
export class UpdateMe {
  constructor(
    @Inject(PROFILES) private readonly profiles: ProfilesRepository,
    @Inject(ContentFilter) private readonly filter: ContentFilter,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(userId: string, body: UpdateMeBody): Promise<void> {
    const current = await this.profiles.findById(userId);
    if (!current) throw new DomainError('not_onboarded');
    const patch: ProfilePatch = {};
    if (body.displayName !== undefined && body.displayName !== current.displayName) {
      this.filter.checkName('display_name', body.displayName, body.locale ?? current.locale);
      patch.displayName = body.displayName;
    }
    if (body.locale !== undefined) patch.locale = body.locale;
    if (body.discreet !== undefined) patch.discreet = body.discreet;
    if (body.showHabits !== undefined) patch.showHabits = body.showHabits;
    // Le sexe ne filtre plus rien (spéc. §27) ; `seeking`, `whom`, `sensitiveConsent` d'une ancienne app sont ignorés.
    if (body.gender !== undefined) {
      patch.gender = body.gender;
      // « Tu es » répondu (plans, ADR 0001 §6) : posé à chaque réponse.
      patch.genderSetAt = this.clock.now().toISOString();
    }
    if (Object.keys(patch).length > 0) await this.profiles.update(userId, patch);
  }
}
