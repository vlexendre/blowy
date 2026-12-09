/**
 * « Pas cette fois » (personne du jour, présentations du jour ; builds « Plans ») : la personne sort des présentations
 * du jour et de `result.people` de la séance, ce jour-là seulement. Rien n'est dit à l'autre, aucun refus n'est écrit
 * (`encounters` intact), l'appariement des jours suivants ne change pas. Idempotent ; la réponse ne dit jamais si
 * l'identifiant existe.
 */
import { Inject, Injectable } from '@nestjs/common';
import type { Env } from '../../../config/env';
import { type Clock, todayOf } from '../../../shared/clock';
import { DomainError } from '../../../shared/errors';
import { hasPlans } from '../../../shared/plans-build';
import { CLOCK, ENV } from '../../../shared/tokens';
import { ENCOUNTER_SKIPS, type EncounterSkipsRepository } from '../ports';

@Injectable()
export class SkipEncounter {
  constructor(
    @Inject(ENCOUNTER_SKIPS) private readonly skips: EncounterSkipsRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async execute(userId: string, other: string): Promise<void> {
    if (!hasPlans(this.env.appVersions)) throw new DomainError('not_found');
    if (other === userId) throw new DomainError('invalid');
    await this.skips.add(userId, todayOf(this.clock), other, this.clock.now().toISOString()).catch((err: unknown) => {
      // Compte de l'autre supprimé entre-temps (clé étrangère) : rien à écarter, même réponse.
      if (!(err instanceof Error && /foreign key|violates/i.test(err.message))) throw err;
    });
  }
}
