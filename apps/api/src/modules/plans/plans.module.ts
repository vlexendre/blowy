import { Global, Module } from '@nestjs/common';
import { CheminModule } from '../chemin/chemin.module';
import { LinksModule } from '../links/links.module';
import { PlanAffinities } from './application/plan-affinities';
import { PlanExits } from './application/plan-exits';
import { PlanNotices } from './application/plan-notices';
import { PlanJobs } from './application/plan.jobs';
import { PlanTable } from './application/plan-table';
import { PlansCore } from './application/plans-core';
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
  controllers: [PlansController, PlanFacesController, PlacesTastesController, PublicPlansController],
  providers: [PlansCore, PlanTable, PlanPresenter, PlansUseCases, PlanJobs, PlanExits, PlanNotices, PlanAffinities],
  exports: [PlansUseCases, PlanJobs, PlanExits, PlanTable],
})
export class PlansModule {}
