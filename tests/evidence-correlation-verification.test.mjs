/**
 * SentinelOps Evidence Correlation, Read-Only Source Lookup & Diagnostics Verification Suite
 * Traceability: Spec §6 Feature 5, §14, §15, Appendix E.3, E.4, F.2, F.3, N.1
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import {
  normalizeErrorMessage,
  computeErrorSignature,
  groupLogsBySignature,
} from '../packages/core/src/evidence/signature.ts';

import {
  calculateEvidenceScore,
  calculateCorrelationScore,
  correlateEvidenceItems,
  DEPLOYMENT_PROXIMITY_CORRELATION_NOTICE,
} from '../packages/core/src/evidence/scoring.ts';

import {
  buildPromqlQuery,
  ALLOWLISTED_METRIC_TYPES,
  VALID_METRIC_WINDOWS,
} from '../packages/core/src/evidence/promql-templates.ts';

import {
  buildLogqlQuery,
  escapeLogqlText,
} from '../packages/core/src/evidence/logql-templates.ts';

import {
  evaluateDeterministicDiagnostics,
} from '../packages/core/src/evidence/diagnostics.ts';

import { GitHubSourceLookupService } from '../services/api/src/evidence/github-source-lookup.service.ts';
import { FixtureEvidenceSource } from '../services/api/src/evidence/fixture-evidence-source.service.ts';
import { LiveEvidenceSource } from '../services/api/src/evidence/live-evidence-source.service.ts';
import { EvidenceCorrelationService } from '../services/api/src/evidence/evidence-correlation.service.ts';
import { EvidenceController } from '../services/api/src/evidence/evidence.controller.ts';

const REPO_ROOT = process.cwd();

describe('Suite 1: Error Normalization & 12-Hex SHA-1 Signature Grouping (Spec Appendix F.2)', () => {
  it('should normalize UUIDs, timestamps, IPs, hex strings, and numbers', () => {
    const rawMsg = 'Failed to connect to 192.168.1.42:8080 at 2026-10-28T14:32:00.123Z for user 550e8400-e29b-41d4-a716-446655440000 with txn 0xdeadbeef1234 after 3 attempts';
    const normalized = normalizeErrorMessage(rawMsg);

    assert.ok(!normalized.includes('192.168.1.42'));
    assert.ok(!normalized.includes('2026-10-28T14:32:00.123Z'));
    assert.ok(!normalized.includes('550e8400-e29b-41d4-a716-446655440000'));
    assert.ok(!normalized.includes('0xdeadbeef1234'));
    assert.ok(normalized.includes('[IP]'));
    assert.ok(normalized.includes('[TIMESTAMP]'));
    assert.ok(normalized.includes('[UUID]'));
    assert.ok(normalized.includes('[HEX]'));
    assert.ok(normalized.includes('[NUM]'));
  });

  it('should generate deterministic 12-hex SHA-1 signatures for identical error classes', () => {
    const msg1 = 'Order 550e8400-e29b-41d4-a716-446655440001 timed out after 3000ms';
    const msg2 = 'Order 6ba7b810-9dad-11d1-80b4-00c04fd430c8 timed out after 5000ms';

    const sig1 = computeErrorSignature('TimeoutError', msg1);
    const sig2 = computeErrorSignature('TimeoutError', msg2);

    assert.equal(sig1.length, 12);
    assert.equal(sig2.length, 12);
    assert.match(sig1, /^[0-9a-f]{12}$/);
    assert.equal(sig1, sig2, 'Both errors should normalize to the same signature');
  });

  it('should group raw logs by service and signature and track occurrence counts and times', () => {
    const sampleLogs = [
      {
        timestamp: '2026-10-28T14:00:00Z',
        service: 'checkout',
        level: 'error',
        message: 'Timeout connecting to payment gateway for txn 0xaaa',
        errorType: 'PaymentGatewayTimeout',
      },
      {
        timestamp: '2026-10-28T14:01:00Z',
        service: 'checkout',
        level: 'error',
        message: 'Timeout connecting to payment gateway for txn 0xbbb',
        errorType: 'PaymentGatewayTimeout',
      },
      {
        timestamp: '2026-10-28T14:02:00Z',
        service: 'checkout',
        level: 'error',
        message: 'Database query failed on table users',
        errorType: 'QueryError',
      },
    ];

    const groups = groupLogsBySignature(sampleLogs);
    assert.equal(groups.length, 2);

    const timeoutGroup = groups.find((g) => g.errorType === 'PaymentGatewayTimeout');
    assert.ok(timeoutGroup);
    assert.equal(timeoutGroup.count, 2);
    assert.equal(timeoutGroup.firstSeen, '2026-10-28T14:00:00Z');
    assert.equal(timeoutGroup.lastSeen, '2026-10-28T14:01:00Z');
    assert.equal(timeoutGroup.sampleMessages.length, 2);
  });
});

describe('Suite 2: Allowlisted PromQL & Escaped LogQL Templates (Spec Appendix E.3, E.4)', () => {
  it('should build valid PromQL queries for all allowlisted metric types', () => {
    for (const metricType of ALLOWLISTED_METRIC_TYPES) {
      const query = buildPromqlQuery({
        service: 'checkout',
        environment: 'production',
        metricType,
        window: '5m',
        startTime: '2026-10-28T14:00:00Z',
        endTime: '2026-10-28T14:30:00Z',
      });
      assert.ok(query.includes('service="checkout"'));
      assert.ok(query.includes('env="production"'));
      assert.ok(query.includes('[5m]') || metricType === 'queue_depth');
    }
  });

  it('should reject non-allowlisted metric types to prevent arbitrary PromQL execution', () => {
    assert.throws(() => {
      buildPromqlQuery({
        service: 'checkout',
        environment: 'production',
        metricType: 'arbitrary_promql_injection{foo="bar"}',
        window: '5m',
        startTime: '2026-10-28T14:00:00Z',
        endTime: '2026-10-28T14:30:00Z',
      });
    }, /not an allowlisted metric type/);
  });

  it('should reject invalid metric windows', () => {
    assert.throws(() => {
      buildPromqlQuery({
        service: 'checkout',
        environment: 'production',
        metricType: 'error_rate',
        window: '999d',
        startTime: '2026-10-28T14:00:00Z',
        endTime: '2026-10-28T14:30:00Z',
      });
    }, /Invalid metric window/);
  });

  it('should escape regex characters and limit filter text in LogQL queries', () => {
    const rawFilter = 'Error in /api/v1/orders?id=[0-9]+ (retry: yes)';
    const escaped = escapeLogqlText(rawFilter);
    assert.ok(!escaped.includes('[0-9]+'));
    assert.ok(escaped.includes('\\[0-9\\]\\+'));

    const longFilter = 'a'.repeat(200);
    const logql = buildLogqlQuery({
      service: 'checkout',
      environment: 'production',
      textFilter: longFilter,
      level: 'error',
      startTime: '2026-10-28T14:00:00Z',
      endTime: '2026-10-28T14:30:00Z',
    });

    assert.ok(logql.query.includes('app="checkout"'));
    assert.ok(logql.query.includes('env="production"'));
    assert.ok(logql.query.includes('level=~"error|ERROR"'));
    assert.ok(logql.textFilterApplied && logql.textFilterApplied.length <= 100);
  });
});

describe('Suite 3: Explainable Multi-Signal Scoring Engine (Spec Appendix F.3 & §14)', () => {
  it('should calculate composite score with exact weights summing to 1.0', () => {
    const score = calculateEvidenceScore({
      timeProximity: 0.9,
      serviceRelationship: 1.0,
      severity: 0.8,
      signatureNovelty: 0.5,
    });

    // 0.40 * 0.9 + 0.25 * 1.0 + 0.20 * 0.8 + 0.15 * 0.5 = 0.845
    assert.equal(score.compositeScore, 0.845);
    assert.equal(score.components.timeProximity, 0.9);
    assert.equal(score.components.serviceRelationship, 1.0);
    assert.equal(score.components.severity, 0.8);
    assert.equal(score.components.signatureNovelty, 0.5);
    assert.ok(score.explanation.includes('0.845'));
  });

  it('should rank items descending by composite score and attach correlation notices to deployments', () => {
    const items = [
      {
        id: 'ev-1',
        type: 'log_group',
        source: 'loki',
        timestamp: '2026-10-28T14:10:00Z',
        service: 'checkout',
        summary: 'Payment timeout spike',
        scoreComponents: {
          timeProximity: 0.8,
          serviceRelationship: 1.0,
          severity: 0.9,
          signatureNovelty: 0.8,
        },
      },
      {
        id: 'ev-2',
        type: 'deployment',
        source: 'deployments',
        timestamp: '2026-10-28T14:05:00Z',
        service: 'checkout',
        summary: 'Deployment of release v2.4.1',
        scoreComponents: {
          timeProximity: 0.95,
          serviceRelationship: 1.0,
          severity: 0.5,
          signatureNovelty: 0.9,
        },
      },
    ];

    const correlated = correlateEvidenceItems(items);
    assert.equal(correlated.length, 2);
    assert.ok(correlated[0].compositeScore >= correlated[1].compositeScore);

    const deploymentItem = correlated.find((i) => i.type === 'deployment');
    assert.ok(deploymentItem);
    assert.equal(deploymentItem.correlationNotice, DEPLOYMENT_PROXIMITY_CORRELATION_NOTICE);
  });
});

describe('Suite 4: EvidenceSource Abstraction & SourceUnavailable Handling (Spec Appendix N.1)', () => {
  it('should return rich mock data in FixtureEvidenceSource', async () => {
    const fixtureSource = new FixtureEvidenceSource();
    const metrics = await fixtureSource.getMetrics({
      service: 'checkout',
      environment: 'production',
      metricType: 'error_rate',
      window: '5m',
      startTime: '2026-10-28T14:00:00Z',
      endTime: '2026-10-28T14:30:00Z',
    });

    assert.equal(metrics.service, 'checkout');
    assert.ok(metrics.points.length > 0);

    const logs = await fixtureSource.getLogs({
      service: 'checkout',
      environment: 'production',
      startTime: '2026-10-28T14:00:00Z',
      endTime: '2026-10-28T14:30:00Z',
      limit: 10,
    });
    assert.ok(Array.isArray(logs));
    assert.ok(logs.length > 0);

    const deployments = await fixtureSource.getDeployments({
      service: 'checkout',
      environment: 'production',
      startTime: '2026-10-28T14:00:00Z',
      endTime: '2026-10-28T14:30:00Z',
    });
    assert.ok(Array.isArray(deployments));
    assert.ok(deployments.length > 0);
  });

  it('should return typed SourceUnavailable when live source cannot reach Prometheus/Loki', async () => {
    const liveSource = new LiveEvidenceSource('http://127.0.0.1:59999', 'http://127.0.0.1:59998');

    const unavailableMetrics = await liveSource.getMetrics({
      service: 'checkout',
      environment: 'production',
      metricType: 'error_rate',
      window: '5m',
      startTime: '2026-10-28T14:00:00Z',
      endTime: '2026-10-28T14:30:00Z',
    });

    assert.equal(unavailableMetrics.status, 'unavailable');
    assert.ok(
      unavailableMetrics.reason === 'provider_unavailable' ||
      unavailableMetrics.reason === 'provider_timeout'
    );

    const unavailableLogs = await liveSource.getLogs({
      service: 'checkout',
      environment: 'production',
      startTime: '2026-10-28T14:00:00Z',
      endTime: '2026-10-28T14:30:00Z',
    });
    assert.equal(unavailableLogs.status, 'unavailable');
    assert.ok(
      unavailableLogs.reason === 'provider_unavailable' ||
      unavailableLogs.reason === 'provider_timeout'
    );
  });
});

describe('Suite 5: Exact-SHA GitHub Source Lookup & Traversal Prevention', () => {
  const sourceLookup = new GitHubSourceLookupService();

  it('should successfully resolve source snippet for valid SHA and local file', async () => {
    const result = await sourceLookup.getSourceSnippet({
      serviceName: 'api',
      commitSha: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
      filePath: 'src/main.ts',
      lineNumber: 10,
      windowSize: 5,
    });

    if (result.status === 'unavailable') {
      assert.fail(`Expected valid snippet but got unavailable: ${result.message}`);
    } else {
      assert.equal(result.filePath, 'src/main.ts');
      assert.equal(result.targetLine, 10);
      assert.ok(result.lines.length > 0);
      assert.equal(result.confidence, 'exact_sha');
    }
  });

  it('should reject invalid or non-hex commit SHAs', async () => {
    const result = await sourceLookup.getSourceSnippet({
      serviceName: 'checkout',
      commitSha: 'invalid-sha-123!!!',
      filePath: 'services/demo/src/checkout.service.ts',
      lineNumber: 10,
    });

    assert.equal(result.status, 'unavailable');
    assert.equal(result.reason, 'mismatched_commit');
  });

  it('should prevent path traversal attempts with ../ and leading slashes', async () => {
    const traversalPaths = [
      '../../etc/passwd',
      '..\\..\\windows\\system32\\cmd.exe',
      '/etc/shadow',
      'C:\\sensitive\\data.txt',
    ];

    for (const badPath of traversalPaths) {
      const result = await sourceLookup.getSourceSnippet({
        serviceName: 'checkout',
        commitSha: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
        filePath: badPath,
        lineNumber: 1,
      });

      assert.equal(result.status, 'unavailable', `Should reject traversal path: ${badPath}`);
      assert.equal(result.reason, 'missing_file');
    }
  });

  it('should return missing_file for nonexistent files', async () => {
    const result = await sourceLookup.getSourceSnippet({
      serviceName: 'checkout',
      commitSha: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
      filePath: 'nonexistent/file/path.ts',
      lineNumber: 5,
    });

    assert.equal(result.status, 'unavailable');
    assert.equal(result.reason, 'missing_file');
  });
});

describe('Suite 6: Deterministic Diagnostics Across the 5 Scenarios (No AI)', () => {
  it('Scenario 1: Error Spike After Deployment', () => {
    const now = new Date().toISOString();
    const finding = evaluateDeterministicDiagnostics({
      serviceName: 'checkout',
      incidentStartTime: now,
      errorRatePoints: [
        { timestamp: now, value: 0.1 },
        { timestamp: now, value: 12.5 },
      ],
      deployments: [
        {
          id: 'dep-1',
          serviceName: 'checkout',
          environment: 'production',
          version: 'v2.4.1',
          commitSha: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
          repositoryName: 'sentinelops',
          deployedBy: 'ci',
          deployedAt: now,
          status: 'completed',
        },
      ],
    });

    assert.equal(finding.scenario, 'error_spike_after_deployment');
    assert.ok(finding.confidence >= 0.9);
    assert.ok(finding.recommendedAction.toLowerCase().includes('roll-back') || finding.recommendedAction.toLowerCase().includes('rollback'));
  });

  it('Scenario 2: Downstream Dependency Failure', () => {
    const now = new Date().toISOString();
    const finding = evaluateDeterministicDiagnostics({
      serviceName: 'checkout',
      incidentStartTime: now,
      dependencyFailureRatePoints: [
        { timestamp: now, value: 15.0 },
      ],
      latencyPoints: [
        { timestamp: now, value: 2500 },
      ],
    });

    assert.equal(finding.scenario, 'downstream_dependency_failure');
    assert.ok(finding.confidence >= 0.85);
    assert.ok(finding.recommendedAction.includes('downstream'));
  });

  it('Scenario 3: Database Connection Pool Exhaustion', () => {
    const now = new Date().toISOString();
    const finding = evaluateDeterministicDiagnostics({
      serviceName: 'inventory',
      incidentStartTime: now,
      groupedErrors: [
        {
          signature: 'a1b2c3d4e5f6',
          errorType: 'PoolExhaustedError',
          normalizedMessage: 'database connection pool exhausted',
          service: 'inventory',
          count: 15,
          firstSeen: now,
          lastSeen: now,
          sampleLogId: 'log-1',
        },
      ],
    });

    assert.equal(finding.scenario, 'database_pool_exhaustion');
    assert.ok(finding.confidence >= 0.8);
    assert.ok(finding.recommendedAction.includes('pool'));
  });

  it('Scenario 4: Transient Burst Recovery', () => {
    const now = new Date().toISOString();
    const finding = evaluateDeterministicDiagnostics({
      serviceName: 'checkout',
      incidentStartTime: now,
      errorRatePoints: [
        { timestamp: now, value: 8.5 },
        { timestamp: now, value: 0.3 },
      ],
    });

    assert.equal(finding.scenario, 'transient_burst_recovery');
    assert.ok(finding.confidence >= 0.7);
  });

  it('Scenario 5: Insufficient Evidence Baseline', () => {
    const now = new Date().toISOString();
    const finding = evaluateDeterministicDiagnostics({
      serviceName: 'checkout',
      incidentStartTime: now,
      errorRatePoints: [],
      latencyPoints: [],
      groupedErrors: [],
    });

    assert.equal(finding.scenario, 'insufficient_evidence');
    assert.ok(finding.dataQualityFlags.includes('INSUFFICIENT_ANOMALY_DENSITY'));
  });
});

describe('Suite 7: REST API Endpoints, RBAC, and Idempotency', () => {
  const controller = new EvidenceController();

  it('should block Viewer from previewing incident evidence with 403 Forbidden', async () => {
    await assert.rejects(
      async () => {
        await controller.previewIncidentEvidence('inc-123', 'viewer', {});
      },
      (err) => {
        assert.equal(err.status, 403);
        assert.ok(err.detail.includes('viewer'));
        return true;
      }
    );
  });

  it('should allow Responder to preview incident evidence and return structured package', async () => {
    const pkg = await controller.previewIncidentEvidence('inc-123', 'responder', {
      serviceName: 'checkout',
      environment: 'production',
      incidentNumber: 'INC-0001',
    });

    assert.equal(pkg.incidentId, 'inc-123');
    assert.equal(pkg.incidentNumber, 'INC-0001');
    assert.equal(pkg.serviceName, 'checkout');
    assert.ok(pkg.items.length > 0);
    assert.ok(pkg.sourceBreakdown.metricsCount > 0);
    assert.ok(pkg.diagnosticFinding);
  });

  it('should return service metrics via controller query', async () => {
    const metrics = await controller.getServiceMetrics('checkout', {
      metricType: 'error_rate',
      window: '5m',
    });

    assert.equal(metrics.service, 'checkout');
    assert.ok(metrics.points.length > 0);
  });

  it('should return service logs via controller query', async () => {
    const logs = await controller.getServiceLogs('checkout', {
      limit: 5,
    });

    assert.ok(Array.isArray(logs));
    assert.ok(logs.length > 0);
  });

  it('should require all parameters for source snippet lookup', async () => {
    await assert.rejects(
      async () => {
        await controller.lookupSourceSnippet({
          serviceName: '',
          commitSha: '',
          filePath: '',
          lineNumber: '',
        });
      },
      (err) => {
        assert.equal(err.status, 400);
        return true;
      }
    );
  });
});

describe('Suite 8: Zero-Secrets Scan Across Evidence Modules', () => {
  it('should ensure no hardcoded API keys or secrets exist in evidence files', () => {
    const filesToCheck = [
      'packages/contracts/src/evidence.ts',
      'packages/core/src/evidence/signature.ts',
      'packages/core/src/evidence/scoring.ts',
      'packages/core/src/evidence/promql-templates.ts',
      'packages/core/src/evidence/logql-templates.ts',
      'packages/core/src/evidence/diagnostics.ts',
      'services/api/src/evidence/github-source-lookup.service.ts',
      'services/api/src/evidence/fixture-evidence-source.service.ts',
      'services/api/src/evidence/live-evidence-source.service.ts',
      'services/api/src/evidence/evidence-correlation.service.ts',
      'services/api/src/evidence/evidence.controller.ts',
    ];

    const secretPatterns = [
      /ghp_[a-zA-Z0-9]{36}/,
      /AKIA[0-9A-Z]{16}/,
      /eyJhbGciOi[a-zA-Z0-9_\-.]+\.[a-zA-Z0-9_\-.]+\.[a-zA-Z0-9_\-.]*/,
      /postgres:\/\/[^:]+:[^@]+@/,
    ];

    for (const relPath of filesToCheck) {
      const fullPath = path.resolve(REPO_ROOT, relPath);
      assert.ok(fs.existsSync(fullPath), `File must exist: ${relPath}`);
      const content = fs.readFileSync(fullPath, 'utf8');

      for (const pattern of secretPatterns) {
        assert.ok(
          !pattern.test(content),
          `Found potential secret matching ${pattern} in ${relPath}`
        );
      }
    }
  });
});
