/**
 * Runbook & Similar Incidents Fallback Fixtures (Profile H & Offline Resilience)
 * Traceability: Spec Feature 7, Feature 11, Appendix J
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import type { Runbook, SimilarIncidentRecord } from './contracts.ts';

export const FALLBACK_RUNBOOKS: Runbook[] = [
  {
    id: 'rb-550e8400-e29b-41d4-a716-446655440001',
    title: 'PostgreSQL Database Connection Pool Exhaustion Recovery',
    slug: 'sop-001-postgres-pool-exhaustion',
    serviceName: 'checkout-service',
    status: 'published',
    category: 'database',
    currentVersion: 2,
    errorSignature: 'PostgresPoolExhaustedException',
    currentContent: 'Standard operational runbook for diagnosing and remediating connection pool starvation in PostgreSQL.',
    sections: {
      symptoms: [
        'Client HTTP 500/504 errors on database-backed API endpoints',
        'Pool wait queue timeout exceeding 30000ms',
        'PostgreSQL pg_stat_activity showing max_connections reached',
      ],
      diagnostics: [
        'Query pg_stat_activity for idle-in-transaction connections',
        'Inspect microservice connection pool metrics in Prometheus',
        'Verify database server CPU and active IOPS capacity',
      ],
      mitigation: [
        'Terminate idle client backends older than 5 minutes',
        'Recycle microservice replica pods in rolling fashion',
        'Temporarily increase pool ceiling if backend capacity permits',
      ],
      rollback: [
        'Restore original connection pool size in configuration',
        'Fail over to standby database replica if master remains hung',
      ],
      escalation: [
        'Escalate to Database Infrastructure Lead if saturation persists after 10m',
        'Notify Incident Commander for customer-facing communication',
      ],
    },
    createdAt: '2026-10-28T00:00:00.000Z',
    updatedAt: '2026-10-28T12:00:00.000Z',
  },
  {
    id: 'rb-550e8400-e29b-41d4-a716-446655440002',
    title: 'Redis Cluster Memory Eviction & Key Expiry Spike',
    slug: 'sop-002-redis-memory-eviction',
    serviceName: 'checkout-service',
    status: 'published',
    category: 'performance',
    currentVersion: 1,
    errorSignature: 'HighMemoryEvictionLoop',
    currentContent: 'Procedures for resolving Redis OOM conditions, volatile eviction storms, and unbounded key growth.',
    sections: {
      symptoms: [
        'Redis info memory command reporting used_memory near maxmemory limit',
        'Sharp increase in evicted_keys metric rate',
        'Sub-millisecond cache hits degrading to multi-second origin misses',
      ],
      diagnostics: [
        'Execute redis-cli --bigkeys to identify oversized data structures',
        'Inspect keyspace expiry distributions and TTL policy',
        'Review recent batch deployment data seeding jobs',
      ],
      mitigation: [
        'Switch maxmemory-policy from volatile-lru to allkeys-lru temporarily',
        'Manually purge non-critical ephemeral cache prefixes',
        'Horizontally shard cache keys across secondary redis node',
      ],
      rollback: [
        'Revert cache eviction policy to volatile-lru',
        'Repopulate essential session tokens from primary database',
      ],
      escalation: [
        'Page Cache & Storage Platform on-call engineer',
        'Alert Lead Architect if core session data is degraded',
      ],
    },
    createdAt: '2026-10-28T00:00:00.000Z',
    updatedAt: '2026-10-28T00:00:00.000Z',
  },
  {
    id: 'rb-550e8400-e29b-41d4-a716-446655440003',
    title: 'Upstream Ingress Gateway 504 Gateway Timeout Triage',
    slug: 'sop-003-ingress-504-timeout',
    serviceName: 'api-gateway',
    status: 'published',
    category: 'networking',
    currentVersion: 1,
    errorSignature: 'UpstreamGateway504Timeout',
    currentContent: 'Troubleshooting guide for ingress controller routing delays, proxy timeouts, and upstream backlog.',
    sections: {
      symptoms: [
        'Ingress controller access logs recording HTTP 504 responses',
        'Upstream response time exceeding 60s proxy deadline',
        'Elevated request queues on backend HTTP load balancers',
      ],
      diagnostics: [
        'Check backend service pod health probes and crash loops',
        'Verify internal DNS resolution latency between gateway and service',
        'Analyze Envoy/Nginx proxy upstream connect duration timers',
      ],
      mitigation: [
        'Enable circuit breaker rate-limiting at ingress boundary',
        'Drain traffic from failing downstream service instances',
        'Temporarily adjust gateway connect/read timeout window',
      ],
      rollback: [
        'Reset ingress timeout thresholds to canonical standard (15s)',
        'Re-enable full traffic routing once health checks stabilize',
      ],
      escalation: [
        'Escalate to Network & Edge Routing Team on-call',
        'Coordinate with product owners for degraded mode messaging',
      ],
    },
    createdAt: '2026-10-28T00:00:00.000Z',
    updatedAt: '2026-10-28T00:00:00.000Z',
  },
  {
    id: 'rb-550e8400-e29b-41d4-a716-446655440004',
    title: 'Background Worker Deadlock & Unclaimed Job Backlog',
    slug: 'sop-004-worker-deadlock-backlog',
    serviceName: 'worker',
    status: 'published',
    category: 'queue',
    currentVersion: 1,
    errorSignature: 'WorkerDeadlockException',
    currentContent: 'Operational protocol for resolving transactional queue contention and clearing stuck worker leases.',
    sections: {
      symptoms: [
        'Growing backlog in background_jobs table with status=queued',
        'Active workers not picking up available jobs despite low CPU',
        'Worker lease expiration timestamps falling behind current time',
      ],
      diagnostics: [
        'Inspect pg_locks for transaction conflicts on background_jobs',
        'Check worker container logs for uncaught thread deadlocks',
        'Verify database transaction isolation level settings',
      ],
      mitigation: [
        'Run manual stale lease reclamation script to unlock orphaned jobs',
        'Restart worker process container instances',
        'Pause low-priority batch job producers to allow queue drain',
      ],
      rollback: [
        'Resume paused queue producers',
        'Restore default concurrency settings on worker daemon',
      ],
      escalation: [
        'Escalate to Queue & Async Processing Subject Matter Expert',
        'Notify Customer Support if background notifications are delayed',
      ],
    },
    createdAt: '2026-10-28T00:00:00.000Z',
    updatedAt: '2026-10-28T00:00:00.000Z',
  },
  {
    id: 'rb-550e8400-e29b-41d4-a716-446655440005',
    title: 'Third-Party Payment Webhook Delivery Failure Triage',
    slug: 'sop-005-payment-webhook-failure',
    serviceName: 'payment-service',
    status: 'published',
    category: 'incident_response',
    currentVersion: 1,
    errorSignature: 'PaymentWebhookDeliveryFailed',
    currentContent: 'Investigation and mitigation steps for dropped or invalid merchant payment webhook callbacks.',
    sections: {
      symptoms: [
        'Incoming webhook signatures failing HMAC verification',
        'Payment status remaining pending past provider settlement window',
        'High rate of 401/403 responses recorded on webhook ingress path',
      ],
      diagnostics: [
        'Verify webhook signing secret synchronization between vault and API',
        'Check clock skew on API server against NTP authoritative sources',
        'Review payment gateway webhook delivery dashboard for provider status',
      ],
      mitigation: [
        'Rotate webhook signing secret if credentials were compromised',
        'Trigger idempotent webhook replay from payment provider console',
        'Enable permissive signature grace window if provider clock drifted',
      ],
      rollback: [
        'Revoke secondary webhook token after reconciliation',
        'Restore strict zero-skew timestamp verification',
      ],
      escalation: [
        'Escalate to Finance Operations & Payment Integration Lead',
        'Initiate merchant partner incident bridge if settlement is impacted',
      ],
    },
    createdAt: '2026-10-28T00:00:00.000Z',
    updatedAt: '2026-10-28T00:00:00.000Z',
  },
  {
    id: 'rb-550e8400-e29b-41d4-a716-446655440006',
    title: 'Production Canary Deployment Error Rate Spike Rollback',
    slug: 'sop-006-canary-rollback',
    serviceName: 'checkout-service',
    status: 'published',
    category: 'deployment',
    currentVersion: 1,
    errorSignature: 'CanaryErrorSpike',
    currentContent: 'Safe rollback procedures for progressive delivery canaries exhibiting elevated error rates.',
    sections: {
      symptoms: [
        'Canary version error rate exceeding 1% baseline threshold',
        'Elevated P99 response latency in canary metrics vs baseline',
        'Automated deployment gate firing warning alerts in telemetry',
      ],
      diagnostics: [
        'Compare error logs between canary and baseline pods',
        'Review git diff for recent changes in canary commit revision',
        'Verify feature flag configuration values active in canary cluster',
      ],
      mitigation: [
        'Immediately shift 100% of user traffic back to stable baseline pods',
        'Scale down canary deployment replica count to zero',
        'Mark release artifact as quarantined in artifact repository',
      ],
      rollback: [
        'Re-enable normal automated progressive rollout once bugfix merges',
        'Execute regression test suite against staging cluster',
      ],
      escalation: [
        'Notify Release Engineering and Service Owning Team Lead',
        'Document incident timeline in post-mortem retrospective',
      ],
    },
    createdAt: '2026-10-28T00:00:00.000Z',
    updatedAt: '2026-10-28T00:00:00.000Z',
  },
];

export const FALLBACK_SIMILAR_INCIDENTS: SimilarIncidentRecord[] = [
  {
    id: 'inc-sim-001',
    incidentNumber: 'INC-2026-0412',
    title: 'Staging Database Connection Pool Saturation',
    serviceName: 'checkout-service',
    severity: 'critical',
    status: 'resolved',
    errorSignature: 'PostgresPoolExhaustedException',
    priorResolution: 'Executed rolling restart of checkout pods to drop stale connections and expanded pool ceiling.',
    resolutionWorked: true,
    resolvedAt: '2026-04-12T16:45:00.000Z',
    similarityScore: 0.94,
    disclaimer: 'Historical similarity does not guarantee current causation. Always verify preconditions before executing runbook actions.',
  },
  {
    id: 'inc-sim-002',
    incidentNumber: 'INC-2026-0810',
    title: 'Database Timeout During Peak Checkout Hours',
    serviceName: 'checkout-service',
    severity: 'high',
    status: 'resolved',
    errorSignature: 'PostgresPoolExhaustedException',
    priorResolution: 'Attempted restart of checkout service pods; did NOT resolve the issue. Root cause was an unindexed sequential scan query lock.',
    resolutionWorked: false,
    resolvedAt: '2026-08-10T19:20:00.000Z',
    similarityScore: 0.88,
    disclaimer: 'Historical similarity does not guarantee current causation. Always verify preconditions before executing runbook actions.',
  },
  {
    id: 'inc-sim-003',
    incidentNumber: 'INC-2026-0904',
    title: 'Redis Cache Eviction Surge During Flash Sale',
    serviceName: 'checkout-service',
    severity: 'high',
    status: 'resolved',
    errorSignature: 'HighMemoryEvictionLoop',
    priorResolution: 'Switched maxmemory-policy to allkeys-lru and cleared temporary promo cache keys.',
    resolutionWorked: true,
    resolvedAt: '2026-09-04T11:15:00.000Z',
    similarityScore: 0.76,
    disclaimer: 'Historical similarity does not guarantee current causation. Always verify preconditions before executing runbook actions.',
  },
  {
    id: 'inc-sim-004',
    incidentNumber: 'INC-2026-1002',
    title: 'Upstream Ingress Timeout During Payment Gateway Migration',
    serviceName: 'checkout-service',
    severity: 'medium',
    status: 'resolved',
    errorSignature: 'UpstreamGateway504Timeout',
    priorResolution: 'Temporarily increased ingress timeout window and throttled concurrency on payment webhook adapter.',
    resolutionWorked: true,
    resolvedAt: '2026-10-02T14:30:00.000Z',
    similarityScore: 0.69,
    disclaimer: 'Historical similarity does not guarantee current causation. Always verify preconditions before executing runbook actions.',
  },
];

