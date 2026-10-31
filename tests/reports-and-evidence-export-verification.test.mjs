/**
 * SentinelOps Post-Incident Reports, Pagination & Evidence Download Verification
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 * Traceability: Spec Section 6 Feature 10, Appendix K, Appendix N.9, §8, §9, §24.2
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { ReportsService } from '../services/api/src/reports/reports.service.ts';
import { ReportBuilderService } from '../services/api/src/reports/report-builder.service.ts';
import { ReportsController } from '../services/api/src/reports/reports.controller.ts';
import { JobsService } from '../services/api/src/jobs/jobs.service.ts';

describe('Suite 1: Report Schema, Generation & Appendix K Compliance', () => {
  const builder = new ReportBuilderService();
  const service = new ReportsService(builder);

  test('should generate a post-incident report complying with Appendix K data shape', () => {
    const report = service.generateReport('a8098c1a-f86e-41da-ad1a-00112444be1e', {
      incidentNumber: 'INC-0001',
      title: 'Database Pool Exhaustion',
      severity: 'SEV-2',
      status: 'RESOLVED',
      serviceName: 'checkout-api',
      environment: 'demo',
      createdAt: '2026-10-28T12:00:00.000Z',
      resolvedAt: '2026-10-28T12:45:00.000Z',
    });

    assert.ok(report.id, 'Report must have a primary UUID/ID');
    assert.equal(report.version, 2, 'New generation increments version');
    assert.equal(report.status, 'draft', 'Newly generated report starts as draft');
    assert.equal(report.generatedJson.synthetic, true, 'Synthetic flag must be true');

    // Appendix K Required Sections
    const json = report.generatedJson;
    assert.ok(json.incident, 'Must contain incident object');
    assert.equal(json.incident.number, 'INC-0001');
    assert.ok(json.executiveSummary, 'Must contain executiveSummary');
    assert.ok(json.impact, 'Must contain impact statement');
    assert.ok(json.detection, 'Must contain detection metadata');
    assert.ok(Array.isArray(json.timeline), 'Must contain timeline array');
    assert.ok(Array.isArray(json.hypotheses), 'Must contain hypotheses array');
    assert.ok(Array.isArray(json.diagnostics), 'Must contain diagnostics array');
    assert.ok(Array.isArray(json.actions), 'Must contain actions array');
    assert.ok(Array.isArray(json.verification), 'Must contain verification array');
    assert.ok(['confirmed', 'likely', 'undetermined'].includes(json.rootCauseStatus));
    assert.ok(json.resolution, 'Must contain resolution text');
    assert.ok(Array.isArray(json.followUps), 'Must contain followUps array');
    assert.ok(Array.isArray(json.limitations), 'Must contain limitations array');
    assert.ok(Array.isArray(json.runbooks), 'Must contain runbooks array');
    assert.ok(json.provider, 'Must contain AI provider metadata');
  });

  test('should export clean Markdown with required section landmarks and synthetic disclosure', () => {
    const exported = service.exportReport('a8098c1a-f86e-41da-ad1a-00112444be1e', 'md');
    assert.equal(exported.contentType, 'text/markdown; charset=utf-8');
    assert.ok(exported.filename.endsWith('-report.md'));

    const md = typeof exported.data === 'string' ? exported.data : '';
    assert.ok(md.includes('# Post-Incident Report: INC-0001'));
    assert.ok(md.includes('SYNTHETIC DATA DISCLOSURE'));
    assert.ok(md.includes('## 1. Executive Summary'));
    assert.ok(md.includes('## 3. Incident Timeline'));
    assert.ok(md.includes('## 4. Root Cause Hypotheses & Evidence'));
    assert.ok(md.includes('## 7. Post-Action Telemetry Verification'));
    assert.ok(md.includes('HTTP 200 OK execution response is explicitly never treated as proof of recovery'));
    assert.ok(md.includes('## 11. AI System Provenance'));
  });

  test('should export canonical JSON adhering to Appendix K schema', () => {
    const exported = service.exportReport('a8098c1a-f86e-41da-ad1a-00112444be1e', 'json');
    assert.equal(exported.contentType, 'application/json; charset=utf-8');
    assert.ok(exported.filename.endsWith('-report.json'));

    const data = exported.data;
    assert.equal(typeof data, 'object');
    assert.equal(data.incident.number, 'INC-0001');
  });
});

describe('Suite 2: Authoritative Fact Immutability & Narrative-Only Editing Guardrail', () => {
  test('should accept edits to narrative fields and increment version', () => {
    const service = new ReportsService();
    const incidentId = 'a8098c1a-f86e-41da-ad1a-00112444be1e';
    const initial = service.getReportByIncidentId(incidentId);

    const updated = service.updateReportNarrative(initial.id, {
      version: initial.version,
      executiveSummary: 'Updated executive summary after post-incident review meeting.',
      impact: 'Confirmed 120 checkout sessions impacted.',
      resolution: 'Permanent pool configuration increased to 100 connections.',
      followUps: ['Added load testing for connection saturation'],
      status: 'final',
    }, 'lead-operator');

    assert.equal(updated.version, initial.version + 1, 'Version must increment on edit');
    assert.equal(updated.executiveSummary, 'Updated executive summary after post-incident review meeting.');
    assert.equal(updated.status, 'final');
    assert.equal(updated.updatedBy, 'lead-operator');

    // Invariant check: authoritative facts are preserved
    assert.equal(updated.generatedJson.incident.number, initial.generatedJson.incident.number);
    assert.deepEqual(updated.generatedJson.timeline, initial.generatedJson.timeline);
    assert.deepEqual(updated.generatedJson.actions, initial.generatedJson.actions);
    assert.deepEqual(updated.generatedJson.verification, initial.generatedJson.verification);
  });

  test('should reject updates with stale version (HTTP 409 Conflict)', () => {
    const service = new ReportsService();
    const incidentId = 'a8098c1a-f86e-41da-ad1a-00112444be1e';
    const initial = service.getReportByIncidentId(incidentId);

    assert.throws(
      () => {
        service.updateReportNarrative(initial.id, {
          version: 999, // Mismatched version
          executiveSummary: 'Malicious out-of-order update attempt',
        });
      },
      (err) => {
        return err.status === 409 && err.title === 'Conflict';
      }
    );
  });
});

describe('Suite 3: Secure Evidence Download & Path Traversal Guards', () => {
  const service = new ReportsService();
  const controller = new ReportsController(service);

  test('should allow responder and admin to download sanitized evidence package', () => {
    const download = controller.downloadEvidence('ev-metric-db-pool-01', 'json', 'responder', 'resp-01');

    assert.equal(download.contentType, 'application/json; charset=utf-8');
    assert.equal(download.filename, 'evidence-ev-metric-db-pool-01.json');
    assert.equal(download.payload.evidenceId, 'ev-metric-db-pool-01');
    assert.equal(download.payload.sanitized, true);
    assert.ok(download.payload.checksum.startsWith('sha256-'));
  });

  test('should block viewer role from downloading raw evidence payloads with HTTP 403 Forbidden', () => {
    assert.throws(
      () => {
        controller.downloadEvidence('ev-metric-db-pool-01', 'json', 'viewer', 'view-01');
      },
      (err) => {
        return err.status === 403 && err.title === 'Forbidden';
      }
    );
  });

  test('should reject path traversal attempts with HTTP 400 Bad Request', () => {
    const maliciousPayloads = [
      '../../etc/passwd',
      '..\\..\\windows\\system32',
      'ev-metric/../secrets',
      'ev-metric%00.json',
      'ev metric pool',
      ';rm -rf /',
    ];

    for (const payload of maliciousPayloads) {
      assert.throws(
        () => {
          controller.downloadEvidence(payload, 'json', 'admin', 'admin-01');
        },
        (err) => {
          return err.status === 400 && err.title === 'Bad Request';
        },
        `Must reject malicious payload: ${payload}`
      );
    }
  });
});

describe('Suite 4: Pagination Across Endpoints', () => {
  const service = new ReportsService();

  test('should correctly paginate reports list and return PaginationMeta', () => {
    // Generate 5 reports for testing pagination
    for (let i = 1; i <= 5; i++) {
      service.generateReport(`incident-${i}`, {
        incidentNumber: `INC-000${i}`,
        title: `Incident ${i}`,
        severity: 'SEV-2',
        status: 'RESOLVED',
        serviceName: 'checkout-api',
        environment: 'demo',
        createdAt: '2026-10-28T12:00:00.000Z',
      });
    }

    const page1 = service.listReports({ page: 1, limit: 2 });
    assert.equal(page1.data.length, 2);
    assert.equal(page1.pagination.page, 1);
    assert.equal(page1.pagination.limit, 2);
    assert.ok(page1.pagination.total >= 6); // seeded + 5
    assert.equal(page1.pagination.hasNext, true);
    assert.equal(page1.pagination.hasPrev, false);

    const page2 = service.listReports({ page: 2, limit: 2 });
    assert.equal(page2.data.length, 2);
    assert.equal(page2.pagination.page, 2);
    assert.equal(page2.pagination.hasPrev, true);
  });

  test('should enforce minimum and maximum limit boundaries (1 to 100)', () => {
    const items = Array.from({ length: 50 }, (_, i) => ({ id: `item-${i}` }));
    const boundedMax = service.paginate(items, 1, 500);
    assert.equal(boundedMax.pagination.limit, 100, 'Max limit is capped at 100');

    const boundedMin = service.paginate(items, 0, 0);
    assert.equal(boundedMin.pagination.page, 1, 'Min page is 1');
    assert.equal(boundedMin.pagination.limit, 1, 'Min limit is 1');
  });
});

describe('Suite 5: RBAC Permission Matrix for Reporting & Export Controls', () => {
  const service = new ReportsService();
  const controller = new ReportsController(service);

  test('Viewer role permissions: can view/export public report, cannot generate or edit', () => {
    // 1. Can view/export (Public read-only with synthetic disclosure)
    const exported = controller.getIncidentReport('a8098c1a-f86e-41da-ad1a-00112444be1e', 'json');
    assert.ok(exported.data);

    // 2. Cannot generate (403)
    assert.throws(
      () => controller.generateIncidentReport('a8098c1a-f86e-41da-ad1a-00112444be1e', {}, 'viewer'),
      (err) => err.status === 403
    );

    // 3. Cannot edit (403)
    assert.throws(
      () => controller.updateReport('r1098c1a-f86e-41da-ad1a-00112444be1e', { version: 1, executiveSummary: 'Hack' }, 'viewer'),
      (err) => err.status === 403
    );
  });

  test('Responder and Admin role permissions: can generate, edit, and download evidence', () => {
    const generated = controller.generateIncidentReport('a8098c1a-f86e-41da-ad1a-00112444be1e', {}, 'responder', 'resp-01');
    assert.ok(generated.id);

    const updated = controller.updateReport(generated.id, { version: generated.version, executiveSummary: 'Reviewed by responder' }, 'responder', 'resp-01');
    assert.equal(updated.executiveSummary, 'Reviewed by responder');

    const evidence = controller.downloadEvidence('ev-metric-db-pool-01', 'json', 'admin', 'admin-01');
    assert.ok(evidence.payload);
  });
});

describe('Suite 6: Durable Background Job Report Generation', () => {
  test('should enqueue report_generation job on durable queue and process with worker', async () => {
    const jobsService = new JobsService({ workerEnabled: true, seedDefault: false });
    const incidentId = 'a8098c1a-f86e-41da-ad1a-00112444be1e';

    const enqueued = await jobsService.enqueue({
      type: 'report_generation',
      incidentId,
      payload: {
        incidentNumber: 'INC-0001',
        format: 'both',
        trigger: 'post_resolution',
      },
      priority: 2,
    });

    assert.ok(enqueued.id);
    assert.equal(enqueued.type, 'report_generation');
    assert.equal(enqueued.status, 'queued');

    // Simulate worker lease & claim
    const claimed = await jobsService.claimNextJob('worker-node-1');
    assert.ok(claimed);
    assert.equal(claimed.type, 'report_generation');
    assert.equal(claimed.status, 'claimed');
    assert.equal(claimed.lockedBy, 'worker-node-1');

    // Complete job with report metadata
    const completed = await jobsService.completeJob(claimed.id, 'worker-node-1', {
      reportId: `rep-${incidentId}-v1`,
      exportedFormats: ['json', 'md'],
      status: 'draft',
    });

    assert.equal(completed.status, 'completed');
    assert.ok(completed.result);
    assert.equal(completed.result.status, 'draft');
  });
});

describe('Suite 7: Zero Secrets Scan Across Milestone Files', () => {
  test('should ensure zero API keys or secrets exist in newly introduced files', () => {
    const filesToScan = [
      'database/migrations/009_incident_reports_and_evidence_export.sql',
      'packages/contracts/src/reports.ts',
      'packages/contracts/src/fixtures/report-canonical.fixture.json',
      'services/api/src/reports/report-builder.service.ts',
      'services/api/src/reports/reports.service.ts',
      'services/api/src/reports/reports.controller.ts',
      'services/api/src/reports/reports.module.ts',
      'services/api/src/app.module.ts',
    ];

    const secretPatterns = [
      /AKIA[0-9A-Z]{16}/,
      /ghp_[a-zA-Z0-9]{36}/,
      /sk-[a-zA-Z0-9]{20,}/,
      /-----BEGIN (RSA|EC|OPENSSH|PRIVATE) KEY-----/,
      /eyJ[a-zA-Z0-9_-]{10,}\.eyJ[a-zA-Z0-9_-]{10,}/,
    ];

    for (const relPath of filesToScan) {
      const fullPath = path.resolve(relPath);
      if (fs.existsSync(fullPath)) {
        const content = fs.readFileSync(fullPath, 'utf8');
        for (const pattern of secretPatterns) {
          assert.equal(pattern.test(content), false, `Secret pattern match in ${relPath}`);
        }
      }
    }
  });
});
