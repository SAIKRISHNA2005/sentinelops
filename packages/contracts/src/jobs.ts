/**
 * Background Job Contracts & DTOs
 * Traceability: Spec §7, §28, ADR-002 (PostgreSQL Durable Queue)
 */

export type JobType =
  | 'investigation'
  | 'telemetry_digest'
  | 'remediation_simulation'
  | 'report_generation';

export type JobStatus =
  | 'queued'
  | 'claimed'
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
  scheduledFor: string; // ISO-8601 UTC
  createdAt: string; // ISO-8601 UTC
  updatedAt: string; // ISO-8601 UTC
  completedAt?: string; // ISO-8601 UTC
  isFixture?: boolean; // Truthful fixture flag
}

export interface EnqueueJobDto {
  type: JobType;
  payload: Record<string, unknown>;
  priority?: number;
  scheduledFor?: string; // ISO-8601 UTC, defaults to now
  isFixture?: boolean;
}

export interface ClaimJobDto {
  workerId: string;
  leaseDurationSeconds?: number; // Defaults to 60s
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

