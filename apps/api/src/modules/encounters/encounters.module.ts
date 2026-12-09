import { SkipEncounter } from './application/skip-encounter.usecase';
import { Module } from '@nestjs/common';
import { LinksModule } from '../links/links.module';
import { PetsModule } from '../pets/pets.module';
import { VisionModule } from '../vision/vision.module';
import { HabitSharingModule } from '../groups/sharing/habit-sharing.module';
import { AnswerEncounter } from './application/answer-encounter.usecase';
import { ListEncounterHistory } from './application/list-encounter-history.usecase';
import { ListEncounters } from './application/list-encounters.usecase';
import { Wave } from './application/wave.usecase';
import { WaveGuard } from './application/wave-guard';
import { EncountersController } from './interface/encounters.controller';

@Module({
  imports: [PetsModule, LinksModule, VisionModule, HabitSharingModule],
  controllers: [EncountersController],
  providers: [ListEncounters, ListEncounterHistory, Wave, AnswerEncounter, WaveGuard, SkipEncounter],
  exports: [Wave, AnswerEncounter, WaveGuard, ListEncounters],
})
export class EncountersModule {}
