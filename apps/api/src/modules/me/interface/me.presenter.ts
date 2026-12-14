import { Inject, Injectable } from '@nestjs/common';
import type { Me } from '@blowy/contract';
import { MEDIA_URL_SECONDS, type Storage } from '../../../integrations/storage/ports';
import type { Env } from '../../../config/env';
import { ageOn } from '@blowy/domain';
import { type Clock, todayOf } from '../../../shared/clock';
import { hasPlans } from '../../../shared/plans-build';
import { CLOCK, ENV, STORAGE } from '../../../shared/tokens';
import { PlansUseCases } from '../../plans/application/plans.usecases';
import { toPetDto } from '../../pets/interface/pet.presenter';
import type { MeResult } from '../application/get-me.usecase';
import { hasPlus } from '../application/plus';
import { toIdentity } from '../../vision/interface/vision.presenter';
import { Stars } from '../../stars/application/stars.service';

@Injectable()
export class MePresenter {
  constructor(
    @Inject(STORAGE) private readonly storage: Storage,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ENV) private readonly env: Env,
    @Inject(PlansUseCases) private readonly plans: PlansUseCases,
    @Inject(Stars) private readonly stars: Stars,
  ) {}

  async present({ profile, pet, place, visionTestDone }: MeResult): Promise<Me> {
    const plus = hasPlus(profile, this.clock.now());
    return {
      id: profile.id,
      displayName: profile.displayName,
      avatarUrl: profile.avatarPath ? await this.storage.signedUrl(profile.avatarPath, MEDIA_URL_SECONDS) : null,
      inviteCode: profile.inviteCode,
      identity: toIdentity(profile, place, plus),
      wordsCode: profile.wordsCode,
      plus,
      visionTestDone,
      pet: toPetDto(pet),
      showHabits: profile.showHabits !== false,
      age: ageOn(profile.birthdate, todayOf(this.clock)),
      // Étoiles : le total du registre des gains (W-GardeRobe, W-Soin, W-B5b).
      stars: await this.stars.total(profile.id),
      // Plans (ADR 0001 §2) : seulement pour les builds « Plans » ; les anciennes ne reçoivent aucune forme nouvelle.
      ...(hasPlans(this.env.appVersions) ? { plans: await this.plans.mePlans(profile, plus) } : {}),
    };
  }
}
