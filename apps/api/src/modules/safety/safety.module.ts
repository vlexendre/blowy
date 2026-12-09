import { Module } from '@nestjs/common';
import { PlansModule } from '../plans/plans.module';
import { Blocks } from './application/blocks.usecase';
import { Report } from './application/report.usecase';
import { SafetyController } from './interface/safety.controller';

@Module({
  imports: [PlansModule],
  controllers: [SafetyController],
  providers: [Blocks, Report],
})
export class SafetyModule {}
