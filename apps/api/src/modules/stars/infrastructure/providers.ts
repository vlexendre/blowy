import type { Provider } from '@nestjs/common';
import { type Adapters, repository } from '../../../persistence/repository';
import { StarsJobs } from '../application/stars.jobs';
import { Stars } from '../application/stars.service';
import { STAR_GRANTS, type StarGrantsRepository } from '../ports';
import { MemoryStarGrants } from './memory-star-grants';
import { SupabaseStarGrants } from './supabase-star-grants';

/** Globaux (CoreModule) : le soin, la séance, le test et `Me` écrivent ou lisent les étoiles. */
export const starsProviders = (adapters: Adapters): Provider[] => [
  repository<StarGrantsRepository>(STAR_GRANTS, adapters, (db) => new MemoryStarGrants(db), (c) => new SupabaseStarGrants(c)),
  Stars,
  StarsJobs,
];
