/**
 * Background Job Contracts & DTOs
 * Traceability: Spec Section 7, Section 28, ADR-002 (PostgreSQL Durable Queue)
 * Authors: Sai Krishnaa (Backend & Platform Lead), Shylesh Kumar (Frontend Lead)
 */

export type JobType =
  | 'investigation'
  | 'telemetry_digest'
  | 'remediation_simulation'
  | 'report_generation'
  | 'verification'
  | 'demo_scenario';

export type JobStatus =
  | 'queued'
  | 'claimed'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface JobRecord {
  id: string; // UUID v4
  type: JobType;
  status: JobStatus;
  payload: Record<string, unknown>;
  result?: Record<string, unknown>;
  errorMessage?: string;
  attempts: number;
  maxAttempts: number;
  priority: number; // 1 (highest) to 10 (lowest), default 5
  lockedBy?: string; // Worker instance identifier
  lockedAt?: string; // ISO-8601 UTC
  leaseExpiresAt?: string; // ISO-8601 UTC
  scheduledFor: string; // ISO-8601 UTC
  idempotencyKey?: string;
  incidentId?: string;
  createdAt: string; // ISO-8601 UTC
  updatedAt: string; // ISO-8601 UTC
  completedAt?: string; // ISO-8601 UTC
  isFixture?: boolean; // Truthful fixture flag
}

export type JobEventType =
  | 'job.enqueued'
  | 'job.claimed'
  | 'job.heartbeat'
  | 'job.progress'
  | 'job.retried'
  | 'job.failed'
  | 'job.lease_recovered'
  | 'job.cancelled'
  | 'job.completed';

export interface JobEventRecord {
  id: string;
  jobId: string;
  sequenceNumber: number;
  eventType: JobEventType;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface EnqueueJobDto {
  type: JobType;
  payload: Record<string, unknown>;
  priority?: number;
  scheduledFor?: string; // ISO-8601 UTC, defaults to now
  idempotencyKey?: string;
  incidentId?: string;
  isFixture?: boolean;
}

export interface ClaimJobDto {
  workerId: string;
  leaseDurationSeconds?: number; // Defaults to 60s
}

export interface HeartbeatJobDto {
  workerId: string;
  extensionSeconds?: number; // Defaults to 60s
}

export interface CompleteJobDto {
  workerId: string;
  result: Record<string, unknown>;
}

export interface FailJobDto {
  workerId: string;
  errorMessage: string;
  shouldRetry?: boolean;
}

export interface CancelJobDto {
  reason?: string;
  cancelledBy?: string;
}

export interface JobFilterQueryDto {
  status?: JobStatus;
  type?: JobType;
  incidentId?: string;
  limit?: number;
}
