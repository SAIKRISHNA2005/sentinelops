/**
 * Background Jobs Queue Service
 * Traceability: Spec §7, §28, ADR-002 (PostgreSQL Queue, Zero BullMQ)
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { JobRecord, EnqueueJobDto } from '../contracts.ts';
import { createNotFoundError, createValidationError } from '../common/filters/problem-details-exception.filter.ts';

export class JobsService {
  private jobs: Map<string, JobRecord> = new Map();

  constructor() {
    this.seedDefaultJob();
  }

  private seedDefaultJob(): void {
    const defaultJob: JobRecord = {
      id: 'e7b9c1d2-3f4a-4c5e-8b6a-7d8e9f0a1b2c',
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
      scheduledFor: '2026-10-28T12:05:05.000Z',
      createdAt: '2026-10-28T12:05:05.000Z',
      updatedAt: '2026-10-28T12:05:05.000Z',
      isFixture: true,
    };
    this.jobs.set(defaultJob.id, defaultJob);
  }

  public async getJobs(): Promise<JobRecord[]> {
    return Array.from(this.jobs.values());
  }

  public async getJobById(id: string): Promise<JobRecord> {
    const job = this.jobs.get(id);
    if (!job) {
      throw createNotFoundError('Background Job', id, `/api/v1/jobs/${id}`);
    }
    return job;
  }

  public async enqueue(dto: EnqueueJobDto): Promise<JobRecord> {
    if (!['investigation', 'telemetry_digest', 'remediation_simulation', 'report_generation'].includes(dto.type)) {
      throw createValidationError(
        [{ name: 'type', reason: 'Invalid job type' }],
        '/api/v1/jobs'
      );
    }

    const crypto = await import('node:crypto');
    const now = new Date().toISOString();
    const newJob: JobRecord = {
      id: crypto.randomUUID(),
      type: dto.type,
      status: 'queued',
      payload: dto.payload || {},
      priority: dto.priority ?? 5,
      attempts: 0,
      maxAttempts: 3,
      scheduledFor: dto.scheduledFor || now,
      createdAt: now,
      updatedAt: now,
      isFixture: dto.isFixture ?? true,
    };

    this.jobs.set(newJob.id, newJob);
    return newJob;
  }
}
