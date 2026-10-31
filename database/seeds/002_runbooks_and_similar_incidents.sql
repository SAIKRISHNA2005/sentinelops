-- =============================================================================
-- Seed 002: Canonical Runbooks (Appendix J) & Historical Incidents (Feature 11)
-- =============================================================================

-- 1. Runbooks Seed Data (6 Canonical Runbooks)
INSERT INTO runbooks (id, title, slug, category, status, current_version, error_signature, created_at, updated_at)
VALUES
  (
    'e3012a91-4433-4f93-bc42-f673551528b1',
    'Database Connection Pool Saturation & Recovery',
    'checkout-db-pool-exhaustion',
    'database',
    'published',
    1,
    'e3a89012f4b1',
    NOW() - INTERVAL '30 days',
    NOW() - INTERVAL '30 days'
  ),
  (
    'e3012a91-4433-4f93-bc42-f673551528b2',
    'Inventory Dependency Timeout & Circuit Breaker SOP',
    'inventory-dependency-timeout',
    'performance',
    'published',
    1,
    'b7f921a4c8e2',
    NOW() - INTERVAL '25 days',
    NOW() - INTERVAL '25 days'
  ),
  (
    'e3012a91-4433-4f93-bc42-f673551528b3',
    'External Payment Gateway Intermittent Failures',
    'payment-gateway-timeout',
    'networking',
    'published',
    1,
    'd8a176e02f9c',
    NOW() - INTERVAL '20 days',
    NOW() - INTERVAL '20 days'
  ),
  (
    'e3012a91-4433-4f93-bc42-f673551528b4',
    'Memory Leak & Elevated Latency Without Errors',
    'memory-leak-restart',
    'performance',
    'published',
    1,
    'a94b3c21e05d',
    NOW() - INTERVAL '15 days',
    NOW() - INTERVAL '15 days'
  ),
  (
    'e3012a91-4433-4f93-bc42-f673551528b5',
    'High 5xx Error Rate After Deployment Rollback SOP',
    'bad-deployment-rollback',
    'deployment',
    'published',
    1,
    '9f8a41b2c6d3',
    NOW() - INTERVAL '10 days',
    NOW() - INTERVAL '10 days'
  ),
  (
    'e3012a91-4433-4f93-bc42-f673551528b6',
    'Queue Backlog & Worker Consumer Scaling',
    'queue-backlog-worker-scale',
    'queue',
    'published',
    1,
    'f108c34e91d0',
    NOW() - INTERVAL '5 days',
    NOW() - INTERVAL '5 days'
  )
ON CONFLICT (id) DO NOTHING;

-- 2. Runbook Versions Seed Data
INSERT INTO runbook_versions (id, runbook_id, version, title, content, sections, error_signature, created_by, created_at)
VALUES
  (
    'f4012a91-4433-4f93-bc42-f673551528c1',
    'e3012a91-4433-4f93-bc42-f673551528b1',
    1,
    'Database Connection Pool Saturation & Recovery',
    'Standard Operating Procedure for handling database connection pool exhaustion in checkout services.',
    '{
      "symptoms": ["Elevated HTTP 500 error rates on /checkout routes", "Logs containing ConnectionPoolExhausted", "Database connection gauge saturation > 90%"],
      "diagnostics": ["Run PromQL sum(pg_stat_activity_count)", "Inspect query duration in slow query log", "Verify active connection count per worker"],
      "mitigation": ["Execute simulated checkout service restart", "Reset idle pool connections", "Temporarily rate limit non-critical checkout traffic"],
      "rollback": ["Revert pool size configuration", "Re-enable traffic queues"],
      "escalation": ["Notify Lead Database Administrator and on-call SRE if saturation persists > 5 minutes"]
    }'::jsonb,
    'e3a89012f4b1',
    'admin@sentinelops.test',
    NOW() - INTERVAL '30 days'
  ),
  (
    'f4012a91-4433-4f93-bc42-f673551528c2',
    'e3012a91-4433-4f93-bc42-f673551528b2',
    1,
    'Inventory Dependency Timeout & Circuit Breaker SOP',
    'Standard Operating Procedure for handling downstream inventory dependency timeouts and tripping fallback circuit breakers.',
    '{
      "symptoms": ["High response latency > 2000ms on stock checks", "Downstream HTTP 504 Gateway Timeout errors", "Circuit breaker state transitions to OPEN"],
      "diagnostics": ["Check dependency_request_duration_seconds for inventory target", "Verify inventory container health probe status", "Examine network latency between services"],
      "mitigation": ["Enable inventory circuit breaker fallback mode", "Serve cached catalog availability", "Restart inventory service container"],
      "rollback": ["Disable fallback mode once inventory endpoint returns HTTP 200 with latency < 150ms"],
      "escalation": ["Escalate to Core Inventory team if downstream service is unresponsive > 10 minutes"]
    }'::jsonb,
    'b7f921a4c8e2',
    'admin@sentinelops.test',
    NOW() - INTERVAL '25 days'
  ),
  (
    'f4012a91-4433-4f93-bc42-f673551528c3',
    'e3012a91-4433-4f93-bc42-f673551528b3',
    1,
    'External Payment Gateway Intermittent Failures',
    'Standard Operating Procedure for handling intermittent failures from external third-party payment processors.',
    '{
      "symptoms": ["Checkout processing errors with E_GATEWAY_TIMEOUT", "Customer drop-off during final card confirmation", "Spike in retry queue count"],
      "diagnostics": ["Query external dependency health dashboard", "Check third-party status page for known outages", "Inspect webhook delivery latency"],
      "mitigation": ["Route traffic to secondary backup payment gateway", "Increase idempotency retry window to 15 seconds", "Notify customers of gateway processing delays"],
      "rollback": ["Switch primary gateway routing back once 100 consecutive probe transactions succeed"],
      "escalation": ["Contact third-party payment partner escalation line and notify Financial Operations"]
    }'::jsonb,
    'd8a176e02f9c',
    'admin@sentinelops.test',
    NOW() - INTERVAL '20 days'
  ),
  (
    'f4012a91-4433-4f93-bc42-f673551528c4',
    'e3012a91-4433-4f93-bc42-f673551528b4',
    1,
    'Memory Leak & Elevated Latency Without Errors',
    'Guidance for diagnosing subtle performance degradation and memory leaks without explicit error codes.',
    '{
      "symptoms": ["Gradual monotonic rise in container RSS memory", "P99 latency creeping from 50ms to 800ms", "Zero HTTP 5xx errors recorded"],
      "diagnostics": ["Inspect container memory usage against cgroup limit", "Generate heap snapshot if debug port open", "Correlate latency degradation with container uptime"],
      "mitigation": ["Execute graceful rolling service restart", "Temporarily increase memory limit buffer", "Clear in-memory LRU cache stores"],
      "rollback": ["Revert configuration flags if memory leak was introduced by recent feature flag"],
      "escalation": ["Assign high-priority bug ticket to owning service team for heap analysis"]
    }'::jsonb,
    'a94b3c21e05d',
    'admin@sentinelops.test',
    NOW() - INTERVAL '15 days'
  ),
  (
    'f4012a91-4433-4f93-bc42-f673551528c5',
    'e3012a91-4433-4f93-bc42-f673551528b5',
    1,
    'High 5xx Error Rate After Deployment Rollback SOP',
    'Standard Operating Procedure for executing an immediate rollback after a faulty deployment.',
    '{
      "symptoms": ["Immediate spike in HTTP 500 error rate following new deployment SHA", "Unhandled exception traces in newly deployed version", "Health check probes failing"],
      "diagnostics": ["Verify commit SHA of active deployment against previous release", "Check application initialization logs for crash loops", "Inspect schema migration compatibility"],
      "mitigation": ["Execute rollback_demo_deployment to previous verified stable SHA", "Purge edge CDN caches", "Verify service recovers to HTTP 200"],
      "rollback": ["If rollback fails due to non-backwards-compatible schema change, engage on-call DBA immediately"],
      "escalation": ["Declare Sev-1 and notify Release Manager and Engineering Lead"]
    }'::jsonb,
    '9f8a41b2c6d3',
    'admin@sentinelops.test',
    NOW() - INTERVAL '10 days'
  ),
  (
    'f4012a91-4433-4f93-bc42-f673551528c6',
    'e3012a91-4433-4f93-bc42-f673551528b6',
    1,
    'Queue Backlog & Worker Consumer Scaling',
    'Standard Operating Procedure for clearing asynchronous queue congestion and scaling worker consumers.',
    '{
      "symptoms": ["demo_queue_depth metric rising continuously", "Message processing delay exceeding 120 seconds", "Notification dispatch SLAs breached"],
      "diagnostics": ["Query queue depth gauge and consumer thread pool utilization", "Check for poisoned / dead-letter messages blocking workers", "Inspect database lock contention in worker queue"],
      "mitigation": ["Scale worker consumer replicas from 2 to 6", "Purge invalid test queue messages using clear_demo_test_queue", "Increase consumer concurrency batch limit"],
      "rollback": ["Scale worker replicas back to baseline once queue backlog is drained"],
      "escalation": ["Alert Asynchronous Messaging team if queue cluster throughput remains saturated"]
    }'::jsonb,
    'f108c34e91d0',
    'admin@sentinelops.test',
    NOW() - INTERVAL '5 days'
  )
ON CONFLICT (runbook_id, version) DO NOTHING;

-- 3. Historical Incidents Seed Data (Feature 11 - Similar Incidents Testing)
INSERT INTO incidents (
  id, incident_number, title, summary, severity, status, service_name, environment,
  error_signature, resolution_summary, created_at, resolved_at
)
VALUES
  (
    'a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b0080',
    'INC-0080',
    'Checkout Database Connection Pool Saturation',
    'Checkout API experienced sudden surge in active database connections leading to pool starvation.',
    'sev-2',
    'resolved',
    'checkout-api',
    'demo',
    'e3a89012f4b1',
    'Reset connection pool handles and restarted checkout-api worker threads.',
    NOW() - INTERVAL '45 days',
    NOW() - INTERVAL '45 days' + INTERVAL '30 minutes'
  ),
  (
    'a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b0081',
    'INC-0081',
    'Inventory Dependency Timeout Latency Surge',
    'Inventory downstream API latency spiked to 2500ms causing cascading HTTP 504 gateway timeouts.',
    'sev-2',
    'resolved',
    'inventory-api',
    'demo',
    'b7f921a4c8e2',
    'Enabled circuit breaker fallback mode to serve cached catalog counts while restarting inventory service.',
    NOW() - INTERVAL '35 days',
    NOW() - INTERVAL '35 days' + INTERVAL '22 minutes'
  ),
  (
    'a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b0082',
    'INC-0082',
    'Notification Worker Queue Backlog Alert',
    'Asynchronous notification queue backlog reached 12,000 pending jobs due to email provider rate limit.',
    'sev-3',
    'resolved',
    'notification-worker',
    'demo',
    'f108c34e91d0',
    'Scaled consumer worker threads and cleared invalid test messages.',
    NOW() - INTERVAL '20 days',
    NOW() - INTERVAL '20 days' + INTERVAL '45 minutes'
  ),
  (
    'a1b2c3d4-e5f6-4a5b-8c9d-0e1f2a3b0083',
    'INC-0083',
    'Checkout Memory Leak and Deadlock Under Load',
    'Checkout service encountered hung worker state and rising memory saturation under peak load.',
    'sev-2',
    'resolved',
    'checkout-api',
    'demo',
    'c49a1e053f88',
    'In-place service reload failed because lock handles remained open; required full container redeployment with clean socket initialization.',
    NOW() - INTERVAL '15 days',
    NOW() - INTERVAL '15 days' + INTERVAL '60 minutes'
  )
ON CONFLICT (id) DO NOTHING;

