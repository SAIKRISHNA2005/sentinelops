import { Module } from '@nestjs/common';
import { RemediationController } from './remediation.controller.ts';
import { RemediationService } from './remediation.service.ts';
import { SimulatedExecutor } from './simulated-executor.service.ts';
import { DemoExecutor } from './demo-executor.service.ts';
import { VerificationService } from './verification.service.ts';

@Module({
  controllers: [RemediationController],
  providers: [RemediationService, SimulatedExecutor, DemoExecutor, VerificationService],
  exports: [RemediationService, SimulatedExecutor, DemoExecutor, VerificationService],
})
export class RemediationModule {}

