/**
 * Synthetic Demo Scenario Contract
 * Traceability: Spec §6, §14, Appendix P.4
 * Authors: Sai Krishnaa (Backend) & Shylesh Kumar (Frontend)
 */

import type { IncidentSeverity } from './incidents.ts';

export interface ScenarioDefinition {
  id: string; // e.g. 'bad-canary-deployment', 'connection-pool-saturation'
  title: string;
  description: string;
  targetService: string;
  severity: IncidentSeverity;
  estimatedDurationSeconds: number;
  isSimulatedOnly: boolean;
  tags: string[];
}

export interface ScenarioExecutionResult {
  scenarioId: string;
  incidentId: string; // UUID v4
  incidentNumber: string; // INC-\d{4}
  status: 'started' | 'completed' | 'failed';
  executionProfile: 'hosted_fixture' | 'local_compose';
  message: string;
  triggeredAt: string; // ISO-8601 UTC
}

export const CANONICAL_DEMO_SCENARIOS: ScenarioDefinition[] = [
  {
    id: 'bad-canary-deployment',
    title: 'Bad Canary Deployment (Checkout Service)',
    description: 'Deployment introduces unhandled billing exception in checkout-service, driving 5xx error rate to 18%.',
    targetService: 'checkout-service',
    severity: 'critical',
    estimatedDurationSeconds: 120,
    isSimulatedOnly: true,
    tags: ['deployment', 'canary', '5xx-spike', 'rollback-candidate'],
  },
  {
    id: 'connection-pool-saturation',
    title: 'Connection Pool Saturation (Inventory Service)',
    description: 'PgBouncer connection pool saturation causes queuing delays and p99 latency spikes over 3500ms.',
    targetService: 'inventory-service',
    severity: 'high',
    estimatedDurationSeconds: 180,
    isSimulatedOnly: true,
    tags: ['database', 'pgbouncer', 'pool-exhaustion', 'latency'],
  },
  {
    id: 'database-deadlock',
    title: 'Order Processing Transaction Deadlock',
    description: 'Row-level locking deadlock between cart checkout and stock reservation tables produces aborts.',
    targetService: 'checkout-service',
    severity: 'high',
    estimatedDurationSeconds: 90,
    isSimulatedOnly: true,
    tags: ['postgres', 'deadlock', 'concurrency', 'transactions'],
  },
  {
    id: 'dependency-latency-spike',
    title: 'Payment Gateway Downstream Latency Spike',
    description: 'External payment partner latency spikes to 8000ms, triggering worker backlog and circuit breaker open state.',
    targetService: 'checkout-service',
    severity: 'critical',
    estimatedDurationSeconds: 240,
    isSimulatedOnly: true,
    tags: ['third-party', 'payment-gateway', 'circuit-breaker', 'cascade'],
  },
  {
    id: 'auth-cert-expiry',
    title: 'Authentication Signing Certificate Expiry',
    description: 'Internal JWT token signing certificate expires, causing widespread 401 Unauthorized API rejections.',
    targetService: 'auth-service',
    severity: 'critical',
    estimatedDurationSeconds: 60,
    isSimulatedOnly: true,
    tags: ['security', 'jwt', 'certificate', 'auth-failure'],
  },
];
