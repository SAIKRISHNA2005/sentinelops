import { Module } from '@nestjs/common';
import { RunbooksController, SimilarIncidentsController } from './runbooks.controller.ts';
import { RunbooksService } from './runbooks.service.ts';

@Module({
  controllers: [RunbooksController, SimilarIncidentsController],
  providers: [RunbooksService],
  exports: [RunbooksService],
})
export class RunbooksModule {}

