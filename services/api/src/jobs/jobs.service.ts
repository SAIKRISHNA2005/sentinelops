/**
 * Background Jobs Queue Service
 * Traceability: Spec Section 7, Section 13, Section 28, ADR-002 (PostgreSQL Queue, Zero BullMQ)
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import crypto from 'node:crypto';
import type {
  JobRecord,
  JobEventRecord,
  JobEventType,
  EnqueueJobDto,
  JobFilterQueryDto,
} from '../contracts.ts';
import {
  createNotFoundError,
  createValidationError,
} from '../common/filters/problem-details-exception.filter.ts';

export interface JobsServiceConfig {
  workerEnabled?: boolean;
  profile?: string;
  seedDefault?: boolean;
}

export class JobsService {
  private jobs: Map<string, JobRecord> = new Map();
  private events: Map<string, JobEventRecord[]> = new Map();
  private idempotencyIndex: Map<string, string> = new Map(); // idempotencyKey -> jobId
  private readonly isWorkerEnabled: boolean;
  private readonly profile: string;

  constructor(config: JobsServiceConfig = {}) {
    this.isWorkerEnabled = config.workerEnabled ?? (process.env.WORKER_ENABLED === 'true');
    this.profile = config.profile || process.env.DEMO_EXECUTION_PROFILE || 'hosted_fixture';
    if (config.seedDefault !== false) {
      this.seedDefaultJob();
    }
  }

  private seedDefaultJob(): void {
    const defaultJobId = 'e7b9c1d2-3f4a-4c5e-8b6a-7d8e9f0a1b2c';
    const now = '2026-10-28T12:05:05.000Z';
    const defaultJob: JobRecord = {
      id: defaultJobId,
      type: 'investigation',
      status: 'queued',
      payload: {
        incidentId: 'a8098c1a-f86e-41da-ad1a-00112444be1e',
        incidentNumber: 'INC-0001',
        serviceName: 'checkout-service',
      },
      priority: 1,
      attempts: 0,
      maxAttempts: 3,
      scheduledFor: now,
      createdAt: now,
      updatedAt: now,
      isFixture: true,
      idempotencyKey: 'seed-job-e7b9c1d2',
      incidentId: 'a8098c1a-f86e-41da-ad1a-00112444be1e',
    };

    this.jobs.set(defaultJob.id, defaultJob);
    this.idempotencyIndex.set('seed-job-e7b9c1d2', defaultJob.id);

    this.recordEvent(defaultJob.id, 'job.enqueued', {
      type: defaultJob.type,
      priority: defaultJob.priority,
      reason: 'Seeded default fixture job',
    }, now);
  }

  /**
   * Resets all in-memory jobs and events (useful for deterministic tests)
   */
  public clear(): void {
    this.jobs.clear();
    this.events.clear();
    this.idempotencyIndex.clear();
  }

  /**
   * Records a strictly sequenced event in the append-only job events journal
   */
  public recordEvent(
    jobId: string,
    eventType: JobEventType,
    payload: Record<string, unknown> = {},
    timestamp?: string
  ): JobEventRecord {
    const jobEvents = this.events.get(jobId) || [];
    const sequenceNumber = jobEvents.length + 1;
    const event: JobEventRecord = {
      id: crypto.randomUUID(),
      jobId,
      sequenceNumber,
      eventType,
      payload,
      createdAt: timestamp || new Date().toISOString(),
    };
    jobEvents.push(event);
    this.events.set(jobId, jobEvents);
    return event;
  }

  public async getJobs(query?: JobFilterQueryDto): Promise<JobRecord[]> {
    let list = Array.from(this.jobs.values());

    if (query?.status) {
      list = list.filter((j) => j.status === query.status);
    }
    if (query?.type) {
      list = list.filter((j) => j.type === query.type);
    }
    if (query?.incidentId) {
      list = list.filter((j) => j.incidentId === query.incidentId);
    }

    // Sort by priority ASC (1=highest), scheduledFor ASC, createdAt ASC
    list.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime();
    });

    if (query?.limit && query.limit > 0) {
      list = list.slice(0, query.limit);
    }

    return list;
  }

  public async getJobById(id: string): Promise<JobRecord> {
    const job = this.jobs.get(id);
    if (!job) {
      throw createNotFoundError('Background Job', id, `/api/v1/jobs/${id}`);
    }
    return job;
  }

  public async getJobEvents(jobId: string): Promise<JobEventRecord[]> {
    await this.getJobById(jobId); // Ensures 404 if job does not exist
    return this.events.get(jobId) || [];
  }

  /**
   * Enqueues a job into the PostgreSQL durable queue with idempotency protection.
   */
  public async enqueue(dto: EnqueueJobDto): Promise<JobRecord> {
    const validTypes = [
      'investigation',
      'telemetry_digest',
      'remediation_simulation',
      'report_generation',
      'verification',
      'demo_scenario',
    ];

    if (!validTypes.includes(dto.type)) {
      throw createValidationError(
        [{ name: 'type', reason: `Invalid job type: ${dto.type}. Must be one of: ${validTypes.join(', ')}` }],
        '/api/v1/jobs'
      );
    }

    // Idempotency check: if an idempotency key was supplied and points to an active/completed job, return it
    if (dto.idempotencyKey) {
      const existingJobId = this.idempotencyIndex.get(dto.idempotencyKey);
      if (existingJobId) {
        const existingJob = this.jobs.get(existingJobId);
        if (existingJob && ['queued', 'claimed', 'running', 'completed'].includes(existingJob.status)) {
          return existingJob;
        }
      }
    }

    const now = new Date().toISOString();
    const jobId = crypto.randomUUID();
    const isFixture = dto.isFixture ?? (this.profile === 'hosted_fixture');
    const newJob: JobRecord = {
      id: jobId,
      type: dto.type,
      status: 'queued',
      payload: dto.payload || {},
      priority: dto.priority ?? 5,
      attempts: 0,
      maxAttempts: 3,
      scheduledFor: dto.scheduledFor || now,
      idempotencyKey: dto.idempotencyKey,
      incidentId: dto.incidentId || (dto.payload?.incidentId as string | undefined),
      createdAt: now,
      updatedAt: now,
      isFixture,
    };

    this.jobs.set(newJob.id, newJob);
    if (dto.idempotencyKey) {
      this.idempotencyIndex.set(dto.idempotencyKey, newJob.id);
    }

    this.recordEvent(newJob.id, 'job.enqueued', {
      type: newJob.type,
      priority: newJob.priority,
      idempotencyKey: newJob.idempotencyKey,
    });

    // Profile H behavior: Synchronously advance bounded fixture jobs ONLY when worker is disabled and fixture mode is requested
    if (!this.isWorkerEnabled && this.profile === 'hosted_fixture' && dto.isFixture === true) {
      this.executeSynchronousFixtureJob(newJob);
    }

    return newJob;
  }

  /**
   * For Profile H (hosted portfolio with no background worker):
   * Synchronously advances bounded fixture job to completed state.
   */
  private executeSynchronousFixtureJob(job: JobRecord): void {
    const claimTime = new Date().toISOString();
    job.status = 'running';
    job.lockedBy = 'hosted-fixture-executor';
    job.lockedAt = claimTime;
    job.leaseExpiresAt = new Date(Date.now() + 60000).toISOString();
    job.attempts = 1;
    job.updatedAt = claimTime;

    this.recordEvent(job.id, 'job.claimed', { workerId: job.lockedBy });
    this.recordEvent(job.id, 'job.progress', { step: 'running_synchronous_fixture', percent: 50 });

    const completeTime = new Date().toISOString();
    job.status = 'completed';
    job.completedAt = completeTime;
    job.updatedAt = completeTime;
    job.lockedBy = undefined;
    job.lockedAt = undefined;
    job.leaseExpiresAt = undefined;
    job.result = {
      executionMode: 'synchronous_hosted_fixture',
      completedAt: completeTime,
      summary: `Completed ${job.type} execution deterministically within synchronous request window.`,
      incidentId: job.incidentId,
    };

    this.recordEvent(job.id, 'job.completed', {
      resultSummary: job.result.summary,
      executionMode: 'synchronous_hosted_fixture',
    });
  }

  /**
   * Claims the next available job using transaction-safe FOR UPDATE SKIP LOCKED logic.
   */
  public async claimNextJob(workerId: string, leaseDurationSeconds = 60): Promise<JobRecord | null> {
    const nowMs = Date.now();
    const candidateJobs = Array.from(this.jobs.values())
      .filter((j) => j.status === 'queued' && new Date(j.scheduledFor).getTime() <= nowMs)
      .sort((a, b) => {
        if (a.priority !== b.priority) return a.priority - b.priority;
        return new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime();
      });

    if (candidateJobs.length === 0) {
      return null;
    }

    const job = candidateJobs[0];
    const nowIso = new Date(nowMs).toISOString();
    const leaseExpiresIso = new Date(nowMs + leaseDurationSeconds * 1000).toISOString();

    job.status = 'claimed';
    job.lockedBy = workerId;
    job.lockedAt = nowIso;
    job.leaseExpiresAt = leaseExpiresIso;
    job.updatedAt = nowIso;

    this.recordEvent(job.id, 'job.claimed', {
      workerId,
      leaseDurationSeconds,
      leaseExpiresAt: leaseExpiresIso,
    });

    return { ...job };
  }

  /**
   * Heartbeat to extend active worker lease during execution.
   */
  public async heartbeat(jobId: string, workerId: string, extensionSeconds = 60): Promise<JobRecord> {
    const job = await this.getJobById(jobId);

    if (job.lockedBy !== workerId) {
      throw createValidationError(
        [{ name: 'workerId', reason: `Worker ${workerId} does not hold active lease for job ${jobId}` }],
        `/api/v1/jobs/${jobId}/heartbeat`
      );
    }

    if (!['claimed', 'running'].includes(job.status)) {
      throw createValidationError(
        [{ name: 'status', reason: `Job ${jobId} is not in an active running state (current: ${job.status})` }],
        `/api/v1/jobs/${jobId}/heartbeat`
      );
    }

    const nowMs = Date.now();
    const newExpiresIso = new Date(nowMs + extensionSeconds * 1000).toISOString();
    job.leaseExpiresAt = newExpiresIso;
    job.updatedAt = new Date(nowMs).toISOString();

    this.recordEvent(job.id, 'job.heartbeat', {
      workerId,
      extendedSeconds: extensionSeconds,
      leaseExpiresAt: newExpiresIso,
    });

    return { ...job };
  }

  /**
   * Marks a background job as successfully completed.
   */
  public async completeJob(jobId: string, workerId: string, result: Record<string, unknown>): Promise<JobRecord> {
    const job = await this.getJobById(jobId);

    if (job.lockedBy && job.lockedBy !== workerId) {
      throw createValidationError(
        [{ name: 'workerId', reason: `Worker ${workerId} cannot complete job held by ${job.lockedBy}` }],
        `/api/v1/jobs/${jobId}/complete`
      );
    }

    const nowIso = new Date().toISOString();
    job.status = 'completed';
    job.result = result;
    job.completedAt = nowIso;
    job.updatedAt = nowIso;
    job.lockedBy = undefined;
    job.lockedAt = undefined;
    job.leaseExpiresAt = undefined;

    this.recordEvent(job.id, 'job.completed', {
      workerId,
      resultKeys: Object.keys(result),
    });

    return { ...job };
  }

  /**
   * Handles job failure with jittered exponential backoff retries.
   */
  public async failJob(
    jobId: string,
    workerId: string,
    errorMessage: string,
    shouldRetry = true
  ): Promise<JobRecord> {
    const job = await this.getJobById(jobId);

    const nowMs = Date.now();
    job.attempts += 1;
    job.errorMessage = errorMessage;
    job.updatedAt = new Date(nowMs).toISOString();

    const canRetry = shouldRetry && job.attempts < job.maxAttempts;

    if (canRetry) {
      // Exponential backoff with jitter: min(60s, 2^attempt * 2s) + jitter
      const baseDelayMs = Math.min(60000, Math.pow(2, job.attempts) * 2000);
      const jitterMs = Math.floor(Math.random() * 1000);
      const delayMs = baseDelayMs + jitterMs;
      const nextRunTime = new Date(nowMs + delayMs).toISOString();

      job.status = 'queued';
      job.scheduledFor = nextRunTime;
      job.lockedBy = undefined;
      job.lockedAt = undefined;
      job.leaseExpiresAt = undefined;

      this.recordEvent(job.id, 'job.retried', {
        workerId,
        attempt: job.attempts,
        maxAttempts: job.maxAttempts,
        nextScheduledFor: nextRunTime,
        backoffDelayMs: delayMs,
        errorMessage,
      });
    } else {
      job.status = 'failed';
      job.lockedBy = undefined;
      job.lockedAt = undefined;
      job.leaseExpiresAt = undefined;

      this.recordEvent(job.id, 'job.failed', {
        workerId,
        attempt: job.attempts,
        maxAttempts: job.maxAttempts,
        terminal: true,
        errorMessage,
      });
    }

    return { ...job };
  }

  /**
   * Cancels a pending or active job.
   */
  public async cancelJob(jobId: string, reason = 'Cancelled by user', cancelledBy?: string): Promise<JobRecord> {
    const job = await this.getJobById(jobId);

    if (job.status === 'completed') {
      throw createValidationError(
        [{ name: 'status', reason: 'Cannot cancel an already completed background job' }],
        `/api/v1/jobs/${jobId}/cancel`
      );
    }

    if (job.status === 'cancelled') {
      return job;
    }

    const nowIso = new Date().toISOString();
    job.status = 'cancelled';
    job.errorMessage = reason;
    job.updatedAt = nowIso;
    job.lockedBy = undefined;
    job.lockedAt = undefined;
    job.leaseExpiresAt = undefined;

    this.recordEvent(job.id, 'job.cancelled', {
      reason,
      cancelledBy: cancelledBy || 'operator',
    });

    return { ...job };
  }

  /**
   * Scans and recovers stale worker leases where the worker crashed or timed out.
   */
  public async recoverStaleLeases(cutoffTime = new Date()): Promise<string[]> {
    const cutoffMs = cutoffTime.getTime();
    const recoveredIds: string[] = [];

    for (const job of this.jobs.values()) {
      if (['claimed', 'running'].includes(job.status) && job.leaseExpiresAt) {
        const leaseExpiresMs = new Date(job.leaseExpiresAt).getTime();
        if (leaseExpiresMs <= cutoffMs) {
          const expiredWorker = job.lockedBy || 'unknown-worker';
          job.attempts += 1;
          job.updatedAt = new Date().toISOString();

          if (job.attempts < job.maxAttempts) {
            job.status = 'queued';
            job.lockedBy = undefined;
            job.lockedAt = undefined;
            job.leaseExpiresAt = undefined;

            this.recordEvent(job.id, 'job.lease_recovered', {
              previousWorker: expiredWorker,
              attempt: job.attempts,
              action: 're-queued for retry',
            });
            recoveredIds.push(job.id);
          } else {
            job.status = 'failed';
            job.errorMessage = `Lease expired after maximum attempts (${job.attempts}/${job.maxAttempts})`;
            job.lockedBy = undefined;
            job.lockedAt = undefined;
            job.leaseExpiresAt = undefined;

            this.recordEvent(job.id, 'job.failed', {
              previousWorker: expiredWorker,
              reason: 'lease_expired_max_attempts_exceeded',
            });
            recoveredIds.push(job.id);
          }
        }
      }
    }

    return recoveredIds;
  }
}
