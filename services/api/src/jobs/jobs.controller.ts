/**
 * Background Jobs Controller
 * Traceability: Spec §7, §28, ADR-002
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { JobsService } from './jobs.service.ts';
import { RolesGuard } from '../common/guards/roles.guard.ts';
import type { EnqueueJobDto, UserRole } from '../contracts.ts';

export class JobsController {
  private operatorGuard = new RolesGuard(['admin', 'operator']);
  private readonly jobsService: JobsService;

  constructor(jobsService: JobsService = new JobsService()) {
    this.jobsService = jobsService;
  }

  public async getAll() {
    return this.jobsService.getJobs();
  }

  public async getOne(id: string) {
    return this.jobsService.getJobById(id);
  }

  public async enqueue(dto: EnqueueJobDto, userRole?: UserRole) {
    this.operatorGuard.canActivate(userRole);
    return this.jobsService.enqueue(dto);
  }
}
