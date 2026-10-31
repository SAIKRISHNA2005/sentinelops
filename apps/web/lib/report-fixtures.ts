/**
 * SentinelOps Post-Incident Report Offline Fixtures & Canonical Appendix K Data
 * Traceability: Spec Feature 10, Appendix K, Appendix N.9
 * Authors: Shylesh Kumar (Frontend Lead), Sai Krishnaa (Backend Lead)
 */

import type { IncidentReportData, ReportRecord } from './contracts';

/**
 * Authoritative Canonical Report Fixture (Appendix K)
 */
export const FALLBACK_REPORT_FIXTURE: IncidentReportData = {
  incident: {
    number: 'INC-0001',
    title: 'Connection Pool Exhaustion on checkout-api after v1.4.2 deployment',
    severity: 'SEV-2',
    status: 'RESOLVED',
    service: 'checkout-api',
    environment: 'demo',
    createdAt: '2026-10-28T12:00:00.000Z',
    resolvedAt: '2026-10-28T12:45:00.000Z',
  },
  synthetic: true,
  executiveSummary:
    'On 2026-10-28 at 12:00 UTC, checkout-api suffered elevated 5xx error rates due to database connection pool saturation. Automated investigation, simulated remediation, and metric verification restored service health within 45 minutes.',
  impact:
    '12% of checkout transaction attempts failed with HTTP 503 Service Unavailable during the 45-minute incident window.',
  detection: {
    source: 'alert',
    ruleName: 'CheckoutHigh5xxRate',
  },
  timeline: [
    {
      at: '2026-10-28T12:00:00.000Z',
      type: 'alert_triggered',
      source: 'prometheus',
      ref: 'alert-inc-0001-01',
      summary: 'Alert CheckoutHigh5xxRate firing on checkout-api',
    },
    {
      at: '2026-10-28T12:02:15.000Z',
      type: 'incident_acknowledged',
      source: 'sentinelops_web',
      ref: 'user-op-01',
      summary: 'Incident acknowledged by operator',
    },
    {
      at: '2026-10-28T12:05:00.000Z',
      type: 'investigation_started',
      source: 'langgraph_engine',
      ref: 'inv-job-001',
      summary: 'Automated investigation workflow started',
    },
    {
      at: '2026-10-28T12:12:30.000Z',
      type: 'remediation_proposed',
      source: 'remediation_service',
      ref: 'prop-inc-0001-01',
      summary: 'Restart checkout-api in simulation mode proposed',
    },
    {
      at: '2026-10-28T12:15:00.000Z',
      type: 'remediation_approved',
      source: 'sentinelops_web',
      ref: 'user-admin-01',
      summary: 'Remediation proposal approved by admin',
    },
    {
      at: '2026-10-28T12:16:00.000Z',
      type: 'remediation_executed',
      source: 'simulated_executor',
      ref: 'exec-inc-0001-01',
      summary: 'Simulated restart action executed with zero network mutation',
    },
    {
      at: '2026-10-28T12:20:00.000Z',
      type: 'verification_completed',
      source: 'verification_service',
      ref: 'ver-inc-0001-01',
      summary: 'Telemetry recovery verified: error rate returned below 0.05 ceiling',
    },
    {
      at: '2026-10-28T12:45:00.000Z',
      type: 'incident_resolved',
      source: 'sentinelops_web',
      ref: 'user-op-01',
      summary: 'Incident marked RESOLVED by human operator',
    },
  ],
  hypotheses: [
    {
      title: 'Database connection pool saturation triggered by slow inventory queries',
      confidence: 0.92,
      confidenceLabel: 'model-provided ranking score',
      evidenceIds: ['ev-metric-db-pool-01', 'ev-log-timeout-02'],
      counterEvidenceIds: [],
      nextChecks: ['Inspect pg_stat_activity query durations'],
    },
  ],
  diagnostics: [
    {
      tool: 'query_prometheus_metrics',
      at: '2026-10-28T12:05:00.000Z',
      outcome: 'ok',
    },
    {
      tool: 'query_loki_logs',
      at: '2026-10-28T12:06:00.000Z',
      outcome: 'ok',
    },
  ],
  actions: [
    {
      proposalId: 'prop-inc-0001-01',
      type: 'restart_demo_service',
      status: 'SIMULATED',
      approvedBy: 'admin@sentinelops.dev',
      executedAt: '2026-10-28T12:16:00.000Z',
      mode: 'simulate',
      outcome: 'Service restart simulated successfully; state reset in synthetic cache',
    },
  ],
  verification: [
    {
      result: 'IMPROVED',
      pre: { errorRate: 0.142, latencyP95Ms: 1420 },
      post: { errorRate: 0.008, latencyP95Ms: 98 },
      thresholds: { errorRateCeiling: 0.05, latencyP95CeilingMs: 300 },
    },
  ],
  rootCauseStatus: 'confirmed',
  resolution:
    'Connection pool saturation cleared via simulated service restart and connection pool reset.',
  followUps: [
    'Increase max_connections parameter in checkout-api database configuration',
    'Implement circuit breaker on inventory-api client to prevent query pileup',
  ],
  limitations: [
    'Payment gateway external telemetry was unobserved during the first 10 minutes',
  ],
  runbooks: [
    {
      id: 'SOP-003',
      version: 1,
      section: 'mitigation',
    },
  ],
  provider: {
    used: 'openrouter',
    model: 'anthropic/claude-3.5-sonnet',
    fallbackPath: [],
    aiStatus: 'succeeded',
  },
};

/**
 * Fallback Database Record for INC-0001
 */
export const FALLBACK_REPORT_RECORD: ReportRecord = {
  id: 'rep-550e8400-e29b-41d4-a716-446655440001',
  incidentId: '550e8400-e29b-41d4-a716-446655440001',
  version: 1,
  status: 'draft',
  title: 'Post-Incident Review: INC-0001 Database Connection Pool Saturation',
  executiveSummary: FALLBACK_REPORT_FIXTURE.executiveSummary,
  impact: FALLBACK_REPORT_FIXTURE.impact,
  rootCauseStatus: 'confirmed',
  resolution: FALLBACK_REPORT_FIXTURE.resolution,
  followUps: FALLBACK_REPORT_FIXTURE.followUps,
  limitations: FALLBACK_REPORT_FIXTURE.limitations,
  generatedJson: FALLBACK_REPORT_FIXTURE,
  narrativeMarkdown: `# Post-Incident Review: INC-0001

## 1. Executive Summary
${FALLBACK_REPORT_FIXTURE.executiveSummary}

## 2. Customer & System Impact
${FALLBACK_REPORT_FIXTURE.impact}

## 3. Detection & Alerting
- Source: \`${FALLBACK_REPORT_FIXTURE.detection.source}\`
- Alert Rule: \`${FALLBACK_REPORT_FIXTURE.detection.ruleName}\`

## 4. Root Cause Analysis
Status: **CONFIRMED**
Connection pool saturation triggered by slow inventory queries after v1.4.2 deployment.

## 5. Chronological Incident Timeline
| Time (UTC) | Type | Source | Summary |
|------------|------|--------|---------|
${FALLBACK_REPORT_FIXTURE.timeline.map((t) => `| ${t.at} | ${t.type} | ${t.source} | ${t.summary} |`).join('\n')}

## 6. Simulated Remediation & Post-Action Verification
- **Simulated Action Executed:** Restart checkout-api (simulate mode)
- **Telemetry Verification:** Error rate improved from 14.2% down to 0.8% (threshold: 5.0%).

## 7. Action Items & Follow-ups
- [ ] Increase max_connections parameter in checkout-api database configuration
- [ ] Implement circuit breaker on inventory-api client to prevent query pileup

## 8. Limitations & Known Gaps
${FALLBACK_REPORT_FIXTURE.limitations[0]}

---
*Generated autonomously by SentinelOps Reliability Engine [SYNTHETIC DATA]*
`,
  createdBy: 'system@sentinelops.dev',
  createdAt: '2026-10-28T12:50:00.000Z',
  updatedAt: '2026-10-28T12:50:00.000Z',
};

export const FALLBACK_REPORTS_LIST: ReportRecord[] = [FALLBACK_REPORT_RECORD];
