import { Inject, Injectable } from '@nestjs/common';
import type { UpdateMeBody } from '@blowy/contract';
import { GENDER_CHANGE_DAYS, LIVE_PLAN_STATUSES, addDays, dayOf, genderChange } from '@blowy/domain';
import { frenchDay } from '../../pets/application/rename-state';
import { DomainError, errorText } from '../../../shared/errors';
import type { PlanSeatsRepository, PlansRepository } from '../../plans/ports';
import { PLAN_SEATS, PLANS } from '../../plans/tokens';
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
    @Inject(PLAN_SEATS) private readonly seats: PlanSeatsRepository,
    @Inject(PLANS) private readonly plans: PlansRepository,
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
    if (body.languages !== undefined) patch.languages = [...new Set(body.languages)];
    if (body.mapPhoto !== undefined) patch.mapPhoto = body.mapPhoto;
    if (body.showHabits !== undefined) patch.showHabits = body.showHabits;
    // Le sexe ne filtre plus rien (spéc. §27) ; `seeking`, `whom`, `sensitiveConsent` d'une ancienne app sont ignorés.
    if (body.gender !== undefined) {
      const now = this.clock.now();
      if (body.gender !== current.gender) {
        // Plans (ADR 0001 §6) : jamais avec une place en cours, une fois tous les 90 jours (abus d'« Entre filles »).
        const mine = await this.seats.listForUser(userId, ['pending', 'confirmed']);
        const seated = mine.length > 0 && (await this.plans.findMany(mine.map((s) => s.planId))).some((p) => LIVE_PLAN_STATUSES.includes(p.status));
        const rule = genderChange({ setAt: current.genderSetAt ?? null, now, seated, from: current.gender });
        if (!rule.allowed) {
          if (rule.reason === 'seated') throw new DomainError('conflict', errorText('genderSeated'));
          const from = addDays(dayOf(new Date(current.genderSetAt as string)), GENDER_CHANGE_DAYS);
          throw new DomainError('conflict', (l) => errorText('genderTooSoon', frenchDay(from, dayOf(now), l))(l));
        }
        patch.gender = body.gender;
        patch.genderSetAt = now.toISOString();
      } else if (!current.genderSetAt) patch.genderSetAt = now.toISOString();
    }
    if (Object.keys(patch).length > 0) await this.profiles.update(userId, patch);
  }
}
