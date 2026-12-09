import type { Provider } from '@nestjs/common';
import { type Adapters, repository } from '../../../persistence/repository';
import type { CareDaysRepository, DailySeancesRepository, SeanceAnswersRepository, SeancePeopleRepository, SeanceStreaksRepository } from '../ports';
import { CARE_DAYS, DAILY_SEANCES, SEANCE_ANSWERS, SEANCE_PEOPLE, SEANCE_STREAKS } from '../tokens';
import { MemoryCareDaysRepository, MemoryDailySeancesRepository, MemorySeanceAnswersRepository, MemorySeancePeopleRepository, MemorySeanceStreaksRepository } from './memory-seance.repositories';
import { SupabaseCareDaysRepository, SupabaseDailySeancesRepository, SupabaseSeanceAnswersRepository, SupabaseSeancePeopleRepository, SupabaseSeanceStreaksRepository } from './supabase-seance.repositories';

/** Dépôts de la séance du jour commune. */
export function seanceRepositories(adapters: Adapters): Provider[] {
  return [
    repository<DailySeancesRepository>(DAILY_SEANCES, adapters, (db) => new MemoryDailySeancesRepository(db), (c) => new SupabaseDailySeancesRepository(c)),
    repository<SeanceAnswersRepository>(SEANCE_ANSWERS, adapters, (db) => new MemorySeanceAnswersRepository(db), (c) => new SupabaseSeanceAnswersRepository(c)),
    repository<SeanceStreaksRepository>(SEANCE_STREAKS, adapters, (db) => new MemorySeanceStreaksRepository(db), (c) => new SupabaseSeanceStreaksRepository(c)),
    repository<SeancePeopleRepository>(SEANCE_PEOPLE, adapters, (db) => new MemorySeancePeopleRepository(db), (c) => new SupabaseSeancePeopleRepository(c)),
    repository<CareDaysRepository>(CARE_DAYS, adapters, (db) => new MemoryCareDaysRepository(db), (c) => new SupabaseCareDaysRepository(c)),
  ];
}
