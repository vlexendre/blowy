import type { Provider } from '@nestjs/common';
import { type Adapters, repository } from '../../../persistence/repository';
import type {
  OpenCitiesRepository,
  PlacesRepository,
  PlanHellosRepository,
  PlanMessagesRepository,
  PlanSeatsRepository,
  PlanShowingsRepository,
  PlansRepository,
  TasteAnswersRepository,
} from '../ports';
import { OPEN_CITIES, PLACES, PLAN_HELLOS, PLAN_MESSAGES, PLAN_SEATS, PLAN_SHOWINGS, PLANS, TASTE_ANSWERS } from '../tokens';
import {
  MemoryOpenCitiesRepository,
  MemoryPlacesRepository,
  MemoryPlanHellosRepository,
  MemoryPlanMessagesRepository,
  MemoryPlanSeatsRepository,
  MemoryPlanShowingsRepository,
  MemoryPlansRepository,
  MemoryTasteAnswersRepository,
} from './memory-plans.repositories';
import {
  SupabasePlacesRepository,
  SupabasePlanHellosRepository,
  SupabasePlanMessagesRepository,
  SupabasePlanSeatsRepository,
  SupabasePlanShowingsRepository,
  SupabasePlansRepository,
  SupabaseTasteAnswersRepository,
  SupabaseOpenCitiesRepository,
} from './supabase-plans.repositories';

/** Dépôts des plans (globaux : la sécurité, la modération et la séance du jour en lisent aussi). */
export function plansRepositories(adapters: Adapters): Provider[] {
  return [
    repository<OpenCitiesRepository>(OPEN_CITIES, adapters, (db) => new MemoryOpenCitiesRepository(db), (c) => new SupabaseOpenCitiesRepository(c)),
    repository<PlacesRepository>(PLACES, adapters, (db) => new MemoryPlacesRepository(db), (c) => new SupabasePlacesRepository(c)),
    repository<PlansRepository>(PLANS, adapters, (db) => new MemoryPlansRepository(db), (c) => new SupabasePlansRepository(c)),
    repository<PlanSeatsRepository>(PLAN_SEATS, adapters, (db) => new MemoryPlanSeatsRepository(db), (c) => new SupabasePlanSeatsRepository(c)),
    repository<PlanMessagesRepository>(PLAN_MESSAGES, adapters, (db) => new MemoryPlanMessagesRepository(db), (c) => new SupabasePlanMessagesRepository(c)),
    repository<PlanHellosRepository>(PLAN_HELLOS, adapters, (db) => new MemoryPlanHellosRepository(db), (c) => new SupabasePlanHellosRepository(c)),
    repository<PlanShowingsRepository>(PLAN_SHOWINGS, adapters, (db) => new MemoryPlanShowingsRepository(db), (c) => new SupabasePlanShowingsRepository(c)),
    repository<TasteAnswersRepository>(TASTE_ANSWERS, adapters, (db) => new MemoryTasteAnswersRepository(db), (c) => new SupabaseTasteAnswersRepository(c)),
  ];
}
