import { Global, Module } from '@nestjs/common';
import { CheminModule } from '../chemin/chemin.module';
import { LinksModule } from '../links/links.module';
import { PlanAffinities } from './application/plan-affinities';
import { PlanFeaturedJobs } from './application/plan-featured.jobs';
import { PlanMemories } from './application/plan-memories';
import { PlanTitleAlerts } from './application/plan-title-alerts';
import { PlanModeration } from './application/plan-moderation';
import { AI_GATEWAY, type AiGateway } from '../../integrations/ai/ai-gateway';
import type { Env } from '../../config/env';
import { ENV } from '../../shared/tokens';
import { AiPlanTitleReviewer, MemoryPlanTitleReviewer } from './infrastructure/title-reviewers';
import { PLAN_TITLE_REVIEWER } from './tokens';
import { PlansAdminController } from './interface/plans-admin.controller';
import { CitiesAdminController, PlacesAdminController } from './interface/places-admin.controller';
import { PlansAdmin } from './application/plans-admin';
import { PlanExits } from './application/plan-exits';
import { PlanNotices } from './application/plan-notices';
import { PlanJobs } from './application/plan.jobs';
import { PlanTable } from './application/plan-table';
import { PlansCore } from './application/plans-core';
import { OpenCities } from './application/open-cities';
import { PlansUseCases } from './application/plans.usecases';
import { PlanPresenter } from './interface/plan.presenter';
import { PlacesTastesController, PlanFacesController, PlansController, PublicPlansController } from './interface/plans.controller';

/**
 * Plans (docs/adr/0001-plans.md §4) : le Quartier, poser, « J’en suis », la tablée, le chat du plan, le lendemain, les
 * lieux et les cinq questions. Dépôts globaux (CoreModule, `plansRepositories`) ; ce module fournit les cas d'usage,
 * la tablée (`PlanTable`, seul endroit qui écrit la confirmation) et le minuteur (`PlanJobs`, listé dans tick/jobs.ts).
 * Global : `PlanExits` (blocage, suppression du compte) sert aussi à la sécurité, au compte et à l'administration.
 */
@Global()
@Module({
  imports: [LinksModule, CheminModule],
  controllers: [PlansAdminController, PlacesAdminController, CitiesAdminController, PlansController, PlanFacesController, PlacesTastesController, PublicPlansController],
  providers: [
    OpenCities,
    PlansCore,
    PlanTable,
    PlanPresenter,
    PlansUseCases,
    PlanJobs,
    PlanExits,
    PlanNotices,
    PlanAffinities,
    PlanModeration,
    PlanMemories,
    PlanFeaturedJobs,
    PlanTitleAlerts,
    PlansAdmin,
    {
      // Relecture des titres : l'IA (passerelle) avec les adaptateurs réels ; un relecteur réglable en mémoire.
      provide: PLAN_TITLE_REVIEWER,
      useFactory: (env: Env, ai: AiGateway) => (env.adapters === 'memory' ? new MemoryPlanTitleReviewer() : new AiPlanTitleReviewer(ai)),
      inject: [ENV, AI_GATEWAY],
    },
  ],
  exports: [OpenCities, PlansUseCases, PlanJobs, PlanFeaturedJobs, PlanExits, PlanTable, PlanModeration, PLAN_TITLE_REVIEWER],
})
export class PlansModule {}
