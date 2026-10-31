/**
 * Background Jobs Controller
 * Traceability: Spec Section 7, Section 13, Section 28, ADR-002
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { JobsService } from './jobs.service.ts';
import { RolesGuard } from '../common/guards/roles.guard.ts';
import type {
  EnqueueJobDto,
  ClaimJobDto,
  HeartbeatJobDto,
  CompleteJobDto,
  FailJobDto,
  CancelJobDto,
  JobFilterQueryDto,
  UserRole,
} from '../contracts.ts';

export class JobsController {
  private operatorGuard = new RolesGuard(['admin', 'operator']);
  private readonly jobsService: JobsService;

  constructor(jobsService: JobsService = new JobsService()) {
    this.jobsService = jobsService;
  }

  public async getAll(query?: JobFilterQueryDto) {
    return this.jobsService.getJobs(query);
  }

  public async getOne(id: string) {
    return this.jobsService.getJobById(id);
  }

  public async getEvents(id: string) {
    return this.jobsService.getJobEvents(id);
  }

  public async enqueue(dto: EnqueueJobDto, userRole?: UserRole) {
    this.operatorGuard.canActivate(userRole);
    return this.jobsService.enqueue(dto);
  }

  public async cancel(id: string, dto?: CancelJobDto, userRole?: UserRole) {
    this.operatorGuard.canActivate(userRole);
    return this.jobsService.cancelJob(id, dto?.reason, userRole);
  }

  public async claim(dto: ClaimJobDto) {
    return this.jobsService.claimNextJob(dto.workerId, dto.leaseDurationSeconds);
  }

  public async heartbeat(id: string, dto: HeartbeatJobDto) {
    return this.jobsService.heartbeat(id, dto.workerId, dto.extensionSeconds);
  }

  public async complete(id: string, dto: CompleteJobDto) {
    return this.jobsService.completeJob(id, dto.workerId, dto.result);
  }

  public async fail(id: string, dto: FailJobDto) {
    return this.jobsService.failJob(id, dto.workerId, dto.errorMessage, dto.shouldRetry);
  }

  public async recoverStaleLeases() {
    return this.jobsService.recoverStaleLeases();
  }
}
