/**
 * Remediation Fallback Fixtures (Profile H & Offline Resilience)
 * Traceability: Spec §10, Appendix B.2, Appendix C, ADR-006
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import type {
  RemediationProposal,
  VerificationResult,
  ActionExecutionRecord,
} from './contracts.ts';

export const FALLBACK_REMEDIATION_PROPOSALS: RemediationProposal[] = [
  {
    id: 'prop-550e8400-e29b-41d4-a716-446655440001',
    incidentId: '550e8400-e29b-41d4-a716-446655440001',
    actionType: 'restart_demo_service',
    target: 'checkout-service',
    targetEnvironment: 'production',
    status: 'pending_approval',
    version: 1,
    params: {
      serviceName: 'checkout-service',
      gracefulTimeoutSeconds: 30,
      reason: 'Recycle postgres client pool connection leaks',
    },
    paramsHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    risk: 'medium',
    preconditions: [
      { check: 'Canary service replica is healthy', required: true, passed: true },
      { check: 'Payment gateway upstream ping is responsive', required: true, passed: true },
      { check: 'Database connection pool utilization < 95%', required: false, passed: false },
    ],
    rollbackPlan: {
      action: 'Re-route traffic to secondary checkout instance',
      risk: 'low',
      steps: [
        'Drain active HTTP connections from primary checkout replica',
        'Direct ingress router to standby checkout pool',
        'Verify health probe returns 200 OK',
      ],
    },
    evidenceIds: ['ev-sig-a1b2c3d4e5f6', 'ev-02'],
    rationale: 'Observed severe connection pool exhaustion in checkout-service leading to elevated P99 latency.',
    expectedOutcome: 'Active pool connections reset from 100/100 to 5/100; P99 latency recovers below 250ms.',
    idempotencyKey: 'idem-rem-prop-001',
    expiresAt: new Date(Date.now() + 45 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
  },
  {
    id: 'prop-550e8400-e29b-41d4-a716-446655440002',
    incidentId: '550e8400-e29b-41d4-a716-446655440001',
    actionType: 'rollback_demo_deployment',
    target: 'checkout-service',
    targetEnvironment: 'production',
    status: 'simulated',
    version: 2,
    params: {
      serviceName: 'checkout-service',
      targetCommitSha: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
      drainTimeoutSeconds: 15,
    },
    paramsHash: '4a5e1e4baab89f3a32518a88c31bc87f618f76673e2cc77ab2127b7afdeda33b',
    risk: 'high',
    preconditions: [
      { check: 'Target commit revision is archived in container registry', required: true, passed: true },
      { check: 'Database migration is backward-compatible', required: true, passed: true },
    ],
    rollbackPlan: {
      action: 'Fast-forward deployment to previous head',
      risk: 'medium',
      steps: [
        'Trigger deployment pipeline with commit head SHA',
        'Verify schema compatibility trigger',
      ],
    },
    evidenceIds: ['ev-sig-a1b2c3d4e5f6'],
    rationale: 'Regression introduced in recent commit causing database connection leak.',
    expectedOutcome: 'Restore checkout-service to stable baseline revision.',
    idempotencyKey: 'idem-rem-prop-002',
    expiresAt: new Date(Date.now() + 120 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    executedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    executedBy: 'operator-1@sentinelops.test',
  },
];

export const FALLBACK_VERIFICATION_RESULTS: Record<string, VerificationResult> = {
  'prop-550e8400-e29b-41d4-a716-446655440002': {
    id: 'verif-550e8400-e29b-41d4-a716-446655440001',
    executionId: 'exec-550e8400-e29b-41d4-a716-446655440001',
    proposalId: 'prop-550e8400-e29b-41d4-a716-446655440002',
    incidentId: '550e8400-e29b-41d4-a716-446655440001',
    outcome: 'IMPROVED',
    preMeasurements: {
      errorRate: 8.4,
      p99LatencyMs: 1450,
      activeConnections: 98,
    },
    postMeasurements: {
      errorRate: 0.2,
      p99LatencyMs: 185,
      activeConnections: 12,
    },
    thresholds: {
      errorRateCeiling: 1.0,
      p99LatencyCeiling: 300,
      activeConnectionsCeiling: 50,
    },
    sampleCount: 3,
    explanation: 'Post-action telemetry window verified across 3 successive samples: error rate dropped from 8.4% to 0.2% (threshold: 1.0%), and P99 latency recovered from 1450ms to 185ms.',
    evaluatedAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
    isConclusive: true,
  },
};

