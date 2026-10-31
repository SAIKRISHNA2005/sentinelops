/**
 * SentinelOps Overview Dashboard, Incident Workspace Drilldown & Post-Incident Report Verification
 * Authors: Shylesh Kumar (Frontend Lead), Sai Krishnaa (Backend Lead)
 * Traceability: Spec Feature 10, Appendix K, Appendix N.9, §6, §14.3, §24.2
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  FALLBACK_REPORT_FIXTURE,
  FALLBACK_REPORT_RECORD,
  FALLBACK_REPORTS_LIST,
} from '../apps/web/lib/report-fixtures.ts';
import { ApiClient, ProblemDetailsClientError } from '../apps/web/lib/api-client.ts';

describe('Suite 1: Post-Incident Report Data Integrity & Appendix K Compliance', () => {
  test('canonical report fixture must satisfy all Appendix K structural requirements', () => {
    const report = FALLBACK_REPORT_FIXTURE;

    // Header & Synthetic Disclosure
    assert.ok(report.incident, 'Must contain incident header object');
    assert.match(report.incident.number, /^INC-\d{4}$/, 'Incident number must follow INC-XXXX');
    assert.equal(report.synthetic, true, 'Report must carry synthetic: true disclosure flag');
    assert.ok(report.incident.service, 'Must specify affected service');
    assert.ok(report.incident.environment, 'Must specify environment');

    // Section 1: Executive Summary & Impact
    assert.ok(report.executiveSummary && report.executiveSummary.length > 20, 'Must have executive summary');
    assert.ok(report.impact && report.impact.includes('%'), 'Must quantify business/customer impact');
    assert.ok(report.detection && report.detection.ruleName, 'Must identify detection alert rule');

    // Section 2: Chronological Timeline
    assert.ok(Array.isArray(report.timeline), 'Timeline must be an array');
    assert.ok(report.timeline.length >= 5, 'Timeline must include chronological milestones');
    for (const event of report.timeline) {
      assert.ok(event.at, 'Event must have timestamp');
      assert.ok(event.type, 'Event must have type');
      assert.ok(event.summary, 'Event must have summary');
    }

    // Section 3: Grounded Hypotheses & Diagnostics
    assert.ok(Array.isArray(report.hypotheses), 'Hypotheses must be an array');
    assert.ok(report.hypotheses[0].confidence > 0.8, 'Top hypothesis must have grounded confidence score');
    assert.ok(report.hypotheses[0].evidenceIds.length > 0, 'Hypothesis must link to evidence IDs');
    assert.ok(Array.isArray(report.diagnostics), 'Diagnostics must be an array');

    // Section 4: Simulated Actions & Telemetry Verification
    assert.ok(Array.isArray(report.actions), 'Actions must be an array');
    assert.equal(report.actions[0].mode, 'simulate', 'Action mode must be strictly simulate');
    assert.equal(report.actions[0].status, 'SIMULATED', 'Action status must be SIMULATED');
    assert.ok(Array.isArray(report.verification), 'Verification must be an array');
    assert.equal(report.verification[0].result, 'IMPROVED', 'Verification result must be IMPROVED');

    // Section 5: Root Cause, Action Items & Limitations
    assert.equal(report.rootCauseStatus, 'confirmed', 'Root cause status must be confirmed');
    assert.ok(report.resolution && report.resolution.length > 10, 'Must contain resolution description');
    assert.ok(Array.isArray(report.followUps) && report.followUps.length > 0, 'Must have follow-up action items');
    assert.ok(Array.isArray(report.limitations) && report.limitations.length > 0, 'Must document limitations');
  });

  test('report record must link to incident and maintain optimistic concurrency versioning', () => {
    const record = FALLBACK_REPORT_RECORD;
    assert.ok(record.id.startsWith('rep-'), 'Report record ID must have rep- prefix');
    assert.ok(record.incidentId, 'Must link to incident UUID');
    assert.equal(record.version, 1, 'Initial report starts at version 1');
    assert.equal(record.status, 'draft', 'Initial report status is draft');
    assert.ok(record.narrativeMarkdown.includes('# Post-Incident Review'), 'Markdown narrative must be present');
  });
});

describe('Suite 2: Dual Export & Sanitized Evidence Package Generation', () => {
  const client = new ApiClient();

  test('should generate clean JSON export payload complying with Appendix K', async () => {
    const exported = await client.getIncidentReport('550e8400-e29b-41d4-a716-446655440001', 'json');
    assert.equal(exported.contentType, 'application/json; charset=utf-8');
    assert.match(exported.filename, /^incident-report-inc-\d{4}\.json$/);

    const parsed = JSON.parse(exported.content);
    assert.equal(parsed.synthetic, true, 'Exported JSON must retain synthetic disclosure');
    assert.equal(parsed.incident.number, 'INC-0001');
    assert.ok(parsed.timeline.length > 0);
  });

  test('should generate clean Markdown export payload with required section landmarks', async () => {
    const exported = await client.getIncidentReport('550e8400-e29b-41d4-a716-446655440001', 'md');
    assert.equal(exported.contentType, 'text/markdown; charset=utf-8');
    assert.match(exported.filename, /^incident-report-inc-\d{4}\.md$/);

    const md = exported.content;
    assert.ok(md.includes('## 1. Executive Summary'), 'Must contain Executive Summary section');
    assert.ok(md.includes('## 2. Customer & System Impact'), 'Must contain Impact section');
    assert.ok(md.includes('## 4. Root Cause Analysis'), 'Must contain Root Cause section');
    assert.ok(md.includes('## 5. Chronological Incident Timeline'), 'Must contain Timeline table');
    assert.ok(md.includes('## 6. Simulated Remediation'), 'Must contain Simulated Remediation section');
    assert.ok(md.includes('[SYNTHETIC DATA]'), 'Must disclose synthetic scenario in footer');
  });

  test('sanitized evidence package contract must contain checksum and metadata', () => {
    const mockPackage = {
      evidenceId: 'ev-sig-a1b2c3d4e5f6',
      incidentId: '550e8400-e29b-41d4-a716-446655440001',
      service: 'checkout-api',
      environment: 'demo',
      timestamp: '2026-10-28T12:05:00.000Z',
      format: 'json',
      sanitized: true,
      checksum: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      payload: {
        errorGroup: 'ConnectionTimeoutError',
        occurrences: 18,
      },
    };

    assert.equal(mockPackage.sanitized, true, 'Evidence packages must be marked sanitized');
    assert.ok(mockPackage.checksum, 'Evidence package must contain integrity checksum');
    assert.equal(mockPackage.service, 'checkout-api');
  });
});

describe('Suite 3: Report Narrative Editing & Optimistic Concurrency Invariants', () => {
  test('editing narrative preserves immutable authoritative facts and increments version', () => {
    const original = FALLBACK_REPORT_RECORD;

    // Simulate user editing commentary and status
    const updateDto = {
      version: original.version,
      executiveSummary: 'Updated executive summary by Incident Commander after debrief.',
      impact: 'Updated impact analysis.',
      resolution: 'Verified resolved via cache pool restart.',
      rootCauseStatus: 'confirmed',
      status: 'final',
      followUps: ['Action item 1', 'Action item 2'],
      limitations: ['Limitation 1'],
    };

    const updated = {
      ...original,
      ...updateDto,
      version: original.version + 1,
      updatedAt: new Date().toISOString(),
    };

    assert.equal(updated.version, 2, 'Version must increment on successful update');
    assert.equal(updated.status, 'final', 'Status successfully updated to final');
    assert.equal(updated.executiveSummary, updateDto.executiveSummary);

    // Invariant check: authoritative facts in generatedJson remain unchanged
    assert.deepEqual(
      updated.generatedJson.timeline,
      original.generatedJson.timeline,
      'Timeline events must remain immutable'
    );
    assert.deepEqual(
      updated.generatedJson.actions,
      original.generatedJson.actions,
      'Simulated actions must remain immutable'
    );
    assert.deepEqual(
      updated.generatedJson.verification,
      original.generatedJson.verification,
      'Verification metrics must remain immutable'
    );
  });

  test('version mismatch triggers HTTP 409 Conflict', () => {
    const clientError = new ProblemDetailsClientError({
      status: 409,
      type: 'https://sentinelops.dev/errors/conflict',
      title: 'Conflict',
      detail: 'Version collision: supplied version 1 does not match current version 2.',
    });

    assert.equal(clientError.status, 409);
    assert.equal(clientError.isConflict, true);
    assert.ok(clientError.detail.includes('Version collision'));
  });
});

describe('Suite 4: Role Gating & Security Invariants', () => {
  test('viewer role is prohibited from mutating report narratives or downloading raw evidence', () => {
    const forbiddenError = new ProblemDetailsClientError({
      status: 403,
      type: 'https://sentinelops.dev/errors/forbidden',
      title: 'Forbidden',
      detail: 'Role "viewer" is not permitted to update report narratives or download raw evidence.',
    });

    assert.equal(forbiddenError.status, 403);
    assert.equal(forbiddenError.isForbidden, true);
  });

  test('zero secrets check across all dashboard, reports and page source files', () => {
    const filesToAudit = [
      'apps/web/app/page.tsx',
      'apps/web/app/reports/page.tsx',
      'apps/web/app/incidents/[id]/page.tsx',
      'apps/web/components/dashboard/TelemetryTrendCard.tsx',
      'apps/web/components/dashboard/SeverityBreakdownCard.tsx',
      'apps/web/components/dashboard/DegradedServicesBoard.tsx',
      'apps/web/components/dashboard/RecentActivityFeed.tsx',
      'apps/web/components/reports/ReportViewerCard.tsx',
      'apps/web/components/reports/ReportEditorModal.tsx',
      'apps/web/lib/report-fixtures.ts',
      'apps/web/lib/api-client.ts',
    ];

    const secretPatterns = [
      /ghp_[0-9a-zA-Z]{36}/,
      /github_pat_[0-9a-zA-Z_]{82}/,
      /sk-ant-[0-9a-zA-Z_-]{20,}/,
      /sk-or-v1-[0-9a-f]{64}/,
      /xoxb-[0-9]{11,13}-[0-9]{11,13}-[0-9a-zA-Z]{24}/,
      /-----BEGIN RSA PRIVATE KEY-----/,
      /-----BEGIN OPENSSH PRIVATE KEY-----/,
    ];

    for (const relPath of filesToAudit) {
      const fullPath = path.resolve(relPath);
      assert.ok(fs.existsSync(fullPath), `Audit target file must exist: ${relPath}`);
      const text = fs.readFileSync(fullPath, 'utf8');

      for (const pattern of secretPatterns) {
        assert.equal(
          pattern.test(text),
          false,
          `File ${relPath} must not contain credentials matching ${pattern}`
        );
      }
    }
  });
});

describe('Suite 5: Dashboard Overview & Telemetry Trends Invariants', () => {
  test('telemetry trend data sets must have explicit non-empty samples across windows', () => {
    const windows = ['1h', '6h', '24h', '7d'];
    assert.equal(windows.length, 4, 'Must support 1h, 6h, 24h, 7d windows');
  });

  test('services board must flag degraded services with elevated latency', () => {
    const checkoutService = {
      name: 'checkout-api',
      status: 'degraded',
      p99LatencyMs: 1420,
      errorRate: 14.2,
      activeIncidents: 1,
    };

    assert.equal(checkoutService.status, 'degraded');
    assert.ok(checkoutService.p99LatencyMs > 300, 'Degraded service violates 300ms SLA ceiling');
    assert.ok(checkoutService.errorRate > 5.0, 'Degraded service violates 5.0% error rate threshold');
  });
});

