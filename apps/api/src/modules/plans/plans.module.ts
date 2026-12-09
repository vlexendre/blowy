import { Module } from '@nestjs/common';
import { PlanJobs } from './application/plan.jobs';
import { PlanTable } from './application/plan-table';
import { PlansCore } from './application/plans-core';
import { PlansUseCases } from './application/plans.usecases';
import { PlanPresenter } from './interface/plan.presenter';
import { PlacesTastesController, PlansController, PublicPlansController } from './interface/plans.controller';

/**
 * Plans (docs/adr/0001-plans.md §4) : le Quartier, poser, « J’en suis », la tablée, le chat du plan, le lendemain, les
 * lieux et les cinq questions. Dépôts globaux (CoreModule, `plansRepositories`) ; ce module fournit les cas d'usage,
 * la tablée (`PlanTable`, seul endroit qui écrit la confirmation) et le minuteur (`PlanJobs`, listé dans tick/jobs.ts).
 */
@Module({
  controllers: [PlansController, PlacesTastesController, PublicPlansController],
  providers: [PlansCore, PlanTable, PlanPresenter, PlansUseCases, PlanJobs],
  exports: [PlansUseCases, PlanJobs],
})
export class PlansModule {}
