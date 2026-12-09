import { Module } from '@nestjs/common';
import { CheminModule } from '../chemin/chemin.module';
import { PlansModule } from '../plans/plans.module';
import { SeanceJobs } from './application/seance.jobs';
import { SeanceService } from './application/seance.service';
import { SeanceController } from './interface/seance.controller';
import { KnownService } from './application/known.service';
import { KnownController } from './interface/known.controller';

/**
 * La séance du jour commune (docs/adr/0001-plans.md, Correction C2). Dépôts globaux (CoreModule,
 * `seanceRepositories`) ; le contenu vient du catalogue du chemin (`CheminContentService`) ; le minuteur (`SeanceJobs`)
 * est listé dans tick/jobs.ts.
 */
@Module({
  imports: [CheminModule, PlansModule],
  controllers: [SeanceController, KnownController],
  providers: [SeanceService, SeanceJobs, KnownService],
  exports: [SeanceJobs],
})
export class SeanceModule {}
