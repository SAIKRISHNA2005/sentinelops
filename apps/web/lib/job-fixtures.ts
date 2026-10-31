/**
 * Durable Job Offline & Hosted Fixture Fallbacks
 * Traceability: Spec Section 7, Section 13, Section 28, ADR-002
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import type { JobRecord, JobEventRecord } from './contracts.ts';

export const FALLBACK_JOBS: JobRecord[] = [
  {
    id: 'e7b9c1d2-3f4a-4c5e-8b6a-7d8e9f0a1b2c',
    type: 'investigation',
    status: 'completed',
    payload: {
      incidentId: 'a8098c1a-f86e-41da-ad1a-00112444be1e',
      incidentNumber: 'INC-0001',
      serviceName: 'checkout-service',
      scope: 'root_cause_analysis',
    },
    result: {
      executionMode: 'synchronous_hosted_fixture',
      completedAt: '2026-10-28T12:05:08.000Z',
      summary: 'Completed investigation execution deterministically within synchronous request window.',
      rootCauseFound: true,
      diagnosticFinding: 'Memory exhaustion due to unindexed query spike',
    },
    attempts: 1,
    maxAttempts: 3,
    priority: 1,
    scheduledFor: '2026-10-28T12:05:05.000Z',
    idempotencyKey: 'seed-job-e7b9c1d2',
    incidentId: 'a8098c1a-f86e-41da-ad1a-00112444be1e',
    createdAt: '2026-10-28T12:05:05.000Z',
    updatedAt: '2026-10-28T12:05:08.000Z',
    completedAt: '2026-10-28T12:05:08.000Z',
    isFixture: true,
  },
  {
    id: 'f8c0d2e3-4a5b-5c6d-9e7f-8a9b0c1d2e3f',
    type: 'remediation_simulation',
    status: 'running',
    payload: {
      incidentId: '550e8400-e29b-41d4-a716-446655440001',
      action: 'scale_service_replicas',
      targetService: 'checkout-service',
      replicas: 4,
    },
    attempts: 1,
    maxAttempts: 3,
    priority: 2,
    lockedBy: 'worker-node-alpha',
    lockedAt: '2026-10-28T14:10:00.000Z',
    leaseExpiresAt: '2026-10-28T14:11:00.000Z',
    scheduledFor: '2026-10-28T14:09:55.000Z',
    idempotencyKey: 'rem-scale-550e8400',
    incidentId: '550e8400-e29b-41d4-a716-446655440001',
    createdAt: '2026-10-28T14:09:55.000Z',
    updatedAt: '2026-10-28T14:10:00.000Z',
    isFixture: true,
  },
  {
    id: 'a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d',
    type: 'telemetry_digest',
    status: 'queued',
    payload: {
      serviceName: 'inventory-service',
      windowMinutes: 15,
    },
    attempts: 0,
    maxAttempts: 3,
    priority: 5,
    scheduledFor: '2026-10-28T14:15:00.000Z',
    idempotencyKey: 'digest-inv-15m',
    createdAt: '2026-10-28T14:05:00.000Z',
    updatedAt: '2026-10-28T14:05:00.000Z',
    isFixture: true,
  },
];

export const FALLBACK_JOB_EVENTS: Record<string, JobEventRecord[]> = {
  'e7b9c1d2-3f4a-4c5e-8b6a-7d8e9f0a1b2c': [
    {
      id: 'ev-job-001',
      jobId: 'e7b9c1d2-3f4a-4c5e-8b6a-7d8e9f0a1b2c',
      sequenceNumber: 1,
      eventType: 'job.enqueued',
      payload: { type: 'investigation', priority: 1, reason: 'Seeded default fixture job' },
      createdAt: '2026-10-28T12:05:05.000Z',
    },
    {
      id: 'ev-job-002',
      jobId: 'e7b9c1d2-3f4a-4c5e-8b6a-7d8e9f0a1b2c',
      sequenceNumber: 2,
      eventType: 'job.claimed',
      payload: { workerId: 'hosted-fixture-executor', leaseDurationSeconds: 60 },
      createdAt: '2026-10-28T12:05:06.000Z',
    },
    {
      id: 'ev-job-003',
      jobId: 'e7b9c1d2-3f4a-4c5e-8b6a-7d8e9f0a1b2c',
      sequenceNumber: 3,
      eventType: 'job.progress',
      payload: { step: 'running_synchronous_fixture', percent: 50 },
      createdAt: '2026-10-28T12:05:07.000Z',
    },
    {
      id: 'ev-job-004',
      jobId: 'e7b9c1d2-3f4a-4c5e-8b6a-7d8e9f0a1b2c',
      sequenceNumber: 4,
      eventType: 'job.completed',
      payload: { executionMode: 'synchronous_hosted_fixture', summary: 'Completed investigation execution deterministically.' },
      createdAt: '2026-10-28T12:05:08.000Z',
    },
  ],
  'f8c0d2e3-4a5b-5c6d-9e7f-8a9b0c1d2e3f': [
    {
      id: 'ev-rem-001',
      jobId: 'f8c0d2e3-4a5b-5c6d-9e7f-8a9b0c1d2e3f',
      sequenceNumber: 1,
      eventType: 'job.enqueued',
      payload: { type: 'remediation_simulation', priority: 2 },
      createdAt: '2026-10-28T14:09:55.000Z',
    },
    {
      id: 'ev-rem-002',
      jobId: 'f8c0d2e3-4a5b-5c6d-9e7f-8a9b0c1d2e3f',
      sequenceNumber: 2,
      eventType: 'job.claimed',
      payload: { workerId: 'worker-node-alpha', leaseDurationSeconds: 60 },
      createdAt: '2026-10-28T14:10:00.000Z',
    },
    {
      id: 'ev-rem-003',
      jobId: 'f8c0d2e3-4a5b-5c6d-9e7f-8a9b0c1d2e3f',
      sequenceNumber: 3,
      eventType: 'job.heartbeat',
      payload: { workerId: 'worker-node-alpha', extendedSeconds: 60 },
      createdAt: '2026-10-28T14:10:25.000Z',
    },
  ],
};

export function createFallbackJob(type: JobRecord['type'], payload: Record<string, unknown> = {}): JobRecord {
  const now = new Date().toISOString();
  return {
    id: `job-mock-${Date.now()}`,
    type,
    status: 'queued',
    payload,
    attempts: 0,
    maxAttempts: 3,
    priority: 5,
    scheduledFor: now,
    createdAt: now,
    updatedAt: now,
    isFixture: true,
  };
}

