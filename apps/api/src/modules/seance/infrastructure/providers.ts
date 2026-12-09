import type { Provider } from '@nestjs/common';
import { type Adapters, repository } from '../../../persistence/repository';
import type { DailySeancesRepository, SeanceAnswersRepository } from '../ports';
import { DAILY_SEANCES, SEANCE_ANSWERS } from '../tokens';
import { MemoryDailySeancesRepository, MemorySeanceAnswersRepository } from './memory-seance.repositories';
import { SupabaseDailySeancesRepository, SupabaseSeanceAnswersRepository } from './supabase-seance.repositories';

/** Dépôts de la séance du jour commune. */
export function seanceRepositories(adapters: Adapters): Provider[] {
  return [
    repository<DailySeancesRepository>(DAILY_SEANCES, adapters, (db) => new MemoryDailySeancesRepository(db), (c) => new SupabaseDailySeancesRepository(c)),
    repository<SeanceAnswersRepository>(SEANCE_ANSWERS, adapters, (db) => new MemorySeanceAnswersRepository(db), (c) => new SupabaseSeanceAnswersRepository(c)),
  ];
}
