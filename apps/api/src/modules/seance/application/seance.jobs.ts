/**
 * Minuteur de la séance du jour commune (Correction C5), idempotent : gèle la séance du lendemain (la première
 * écriture gagne, `daily_seances`), efface les réponses de plus de 90 jours et les signaux de soin de plus de 35 jours.
 */
import { Inject, Injectable } from '@nestjs/common';
import { addDays, dayOf, seanceAnswersKeptFrom } from '@blowy/domain';
import type { TickJob } from '../../tick/tick-job';
import type { CareDaysRepository, SeanceAnswersRepository } from '../ports';
import { CARE_DAYS, SEANCE_ANSWERS } from '../tokens';
import { SeanceService } from './seance.service';

/** Réponses effacées par passage (le reste au passage suivant). */
const PURGE_BATCH = 2000;
/** `care_days` : effacés après 35 jours. */
const CARE_DAYS_KEEP = 35;

@Injectable()
export class SeanceJobs implements TickJob {
  constructor(
    @Inject(SeanceService) private readonly seance: SeanceService,
    @Inject(SEANCE_ANSWERS) private readonly answers: SeanceAnswersRepository,
    @Inject(CARE_DAYS) private readonly careDays: CareDaysRepository,
  ) {}

  async runDue(now: Date): Promise<number> {
    const today = dayOf(now);
    let done = 0;
    // Aujourd'hui (rattrapage si le minuteur a manqué la veille) et demain.
    for (const day of [today, addDays(today, 1)]) if (await this.seance.frozen(day)) done += 1;
    done += await this.answers.purgeBefore(seanceAnswersKeptFrom(today), PURGE_BATCH);
    // Signaux de soin gardés 35 jours (C5).
    done += await this.careDays.purgeBefore(addDays(today, -CARE_DAYS_KEEP), PURGE_BATCH);
    return done;
  }
}
