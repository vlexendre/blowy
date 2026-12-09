/**
 * Minuteur de la séance du jour commune (Correction C5), idempotent : gèle la séance du lendemain (la première
 * écriture gagne, `daily_seances`), et efface les réponses de plus de 90 jours. `care_days` arrive avec le lot 2.
 */
import { Inject, Injectable } from '@nestjs/common';
import { addDays, dayOf, seanceAnswersKeptFrom } from '@blowy/domain';
import type { TickJob } from '../../tick/tick-job';
import type { SeanceAnswersRepository } from '../ports';
import { SEANCE_ANSWERS } from '../tokens';
import { SeanceService } from './seance.service';

/** Réponses effacées par passage (le reste au passage suivant). */
const PURGE_BATCH = 2000;

@Injectable()
export class SeanceJobs implements TickJob {
  constructor(
    @Inject(SeanceService) private readonly seance: SeanceService,
    @Inject(SEANCE_ANSWERS) private readonly answers: SeanceAnswersRepository,
  ) {}

  async runDue(now: Date): Promise<number> {
    const today = dayOf(now);
    let done = 0;
    // Aujourd'hui (rattrapage si le minuteur a manqué la veille) et demain.
    for (const day of [today, addDays(today, 1)]) if (await this.seance.frozen(day)) done += 1;
    done += await this.answers.purgeBefore(seanceAnswersKeptFrom(today), PURGE_BATCH);
    return done;
  }
}
