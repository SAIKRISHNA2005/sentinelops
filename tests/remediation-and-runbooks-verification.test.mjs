/**
 * Automated Verification Suite: Runbooks, Similar Incidents, Version-Bound Approvals & Remediation
 * Traceability: Spec §6 (Features 7, 8, 9, 11), Appendix B.2, B.5, Appendix C, ADR-006
 * Author: Sai Krishnaa (Backend & Platform Lead)
 */

import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { RunbooksService } from '../services/api/src/runbooks/runbooks.service.ts';
import { RemediationService } from '../services/api/src/remediation/remediation.service.ts';
import { SimulatedExecutor } from '../services/api/src/remediation/simulated-executor.service.ts';
import { DemoExecutor } from '../services/api/src/remediation/demo-executor.service.ts';
import { VerificationService } from '../services/api/src/remediation/verification.service.ts';
import {
  validateActionParams,
  computeParamsHash,
  evaluatePreconditions,
} from '../services/api/src/remediation/action-catalog.ts';

describe('Suite 1: Runbook Management, Immutable Versioning & FTS (Feature 7, Appendix J)', () => {
  let runbooksService;

  before(() => {
    runbooksService = new RunbooksService();
  });

  test('should list pre-seeded canonical runbooks and exclude archived by default', () => {
    const active = runbooksService.listRunbooks();
    assert.ok(active.length >= 6, 'Should load at least 6 canonical runbooks');

    const poolRunbook = active.find((r) => r.slug === 'checkout-db-pool-exhaustion');
    assert.ok(poolRunbook, 'Database pool runbook must exist');
    assert.equal(poolRunbook.category, 'database');
    assert.equal(poolRunbook.currentVersion, 1);
    assert.equal(poolRunbook.status, 'published');
  });

  test('should create a runbook starting at version 1 and update by creating immutable version 2', () => {
    const created = runbooksService.createRunbook(
      {
        title: 'Cache Invalidation Runbook',
        category: 'performance',
        content: 'Steps to flush redis cache.',
        sections: {
          symptoms: ['High cache miss rate'],
          diagnostics: ['Query redis INFO stats'],
          mitigation: ['Flush staging cache'],
          rollback: ['Restore cache backup'],
          escalation: ['Page on-call'],
        },
      },
      { id: 'user-admin', role: 'admin' }
    );

    assert.equal(created.currentVersion, 1);

    // Update runbook -> creates version 2
    const updated = runbooksService.updateRunbook(
      created.id,
      {
        content: 'Updated content with revised flush command.',
        sections: {
          symptoms: ['High cache miss rate and memory saturation'],
          diagnostics: ['Query redis INFO stats', 'Inspect memory keyspace'],
          mitigation: ['Execute selective flush'],
          rollback: ['Restore cache backup'],
          escalation: ['Page on-call'],
        },
      },
      { id: 'user-admin', role: 'admin' }
    );

    assert.equal(updated.currentVersion, 2, 'Runbook currentVersion must increment to 2');

    // Retrieve historical version 1
    const v1 = runbooksService.getRunbookVersion(created.id, 1);
    assert.equal(v1.version, 1);
    assert.equal(v1.content, 'Steps to flush redis cache.', 'Version 1 must remain immutable');

    // Retrieve version 2
    const v2 = runbooksService.getRunbookVersion(created.id, 2);
    assert.equal(v2.version, 2);
    assert.equal(v2.content, 'Updated content with revised flush command.');
  });

  test('should soft-delete runbook via archived_at and exclude from active listings', () => {
    const created = runbooksService.createRunbook(
      {
        title: 'Temporary Runbook',
        category: 'general',
        content: 'To be archived.',
        sections: { symptoms: [], diagnostics: [], mitigation: [], rollback: [], escalation: [] },
      },
      { id: 'user-admin', role: 'admin' }
    );

    const archived = runbooksService.archiveRunbook(created.id, { id: 'user-admin', role: 'admin' });
    assert.equal(archived.status, 'archived');
    assert.ok(archived.archivedAt, 'archivedAt timestamp must be populated');

    const activeList = runbooksService.listRunbooks();
    assert.ok(!activeList.some((r) => r.id === created.id), 'Archived runbook must be excluded from default list');

    const allList = runbooksService.listRunbooks({ q: '', includeArchived: true });
    assert.ok(allList.some((r) => r.id === created.id), 'Archived runbook must appear when includeArchived=true');
  });

  test('should perform full-text search with ranking and report empty notice when no matches found', () => {
    const searchResult = runbooksService.searchRunbooks({ q: 'ConnectionPoolExhausted' });
    assert.ok(searchResult.matches.length > 0, 'Should find matches for error text');
    assert.equal(searchResult.matches[0].slug, 'checkout-db-pool-exhaustion');

    const emptyResult = runbooksService.searchRunbooks({ q: 'nonexistent_symbol_xyz123' });
    assert.equal(emptyResult.matches.length, 0);
    assert.equal(emptyResult.notice, 'no relevant runbook found');
  });
});

describe('Suite 2: Similar Incidents Search & Prior Resolution Tracking (Feature 11)', () => {
  let runbooksService;

  before(() => {
    runbooksService = new RunbooksService();
  });

  test('should retrieve similar incidents matching error signature and verify resolutionWorked flag', () => {
    const result = runbooksService.findSimilarIncidents({
      incidentId: 'current-incident',
      errorSignature: 'e3a89012f4b1',
    });

    assert.ok(result.incidents.length > 0, 'Should find historical incident with matching signature');
    const matched = result.incidents[0];
    assert.equal(matched.incidentNumber, 'INC-0080');
    assert.equal(matched.resolutionWorked, true, 'Resolution for INC-0080 should have worked');
    assert.ok(result.disclaimer.includes('Textual similarity does NOT prove identical root cause'));
  });

  test('should accurately report historical incidents where earlier resolution did NOT work', () => {
    const result = runbooksService.findSimilarIncidents({
      incidentId: 'current-incident',
      errorSignature: 'c49a1e053f88',
    });

    assert.ok(result.incidents.length > 0, 'Should find historical INC-0083');
    const failedResolutionInc = result.incidents.find((i) => i.incidentNumber === 'INC-0083');
    assert.ok(failedResolutionInc);
    assert.equal(failedResolutionInc.resolutionWorked, false, 'INC-0083 resolutionWorked must be false');
  });
});

describe('Suite 3: Remediation Action Catalogue & Zod Validation (Feature 8, Appendix C)', () => {
  test('should validate allowable action params for all 5 canonical actions', () => {
    const restartParams = validateActionParams('restart_demo_service', { service: 'checkout-api' });
    assert.equal(restartParams.service, 'checkout-api');

    const rollbackParams = validateActionParams('rollback_demo_deployment', { service: 'checkout-api', targetVersion: 'v1.4.1' });
    assert.equal(rollbackParams.targetVersion, 'v1.4.1');

    const flagParams = validateActionParams('disable_demo_feature_flag', { service: 'inventory-api', flag: 'enable_promo' });
    assert.equal(flagParams.flag, 'enable_promo');

    const queueParams = validateActionParams('clear_demo_test_queue', { queue: 'notifications' });
    assert.equal(queueParams.queue, 'notifications');

    const simParams = validateActionParams('simulate_remediation', { scenarioId: 'scen-1', effect: 'improve' });
    assert.equal(simParams.effect, 'improve');
  });

  test('should reject unallowlisted and dangerous action commands', () => {
    assert.throws(() => {
      validateActionParams('execute_shell_command', { command: 'rm -rf /' });
    }, /Unsupported remediation action type/);

    assert.throws(() => {
      validateActionParams('drop_database_table', { table: 'users' });
    }, /Unsupported remediation action type/);
  });

  test('should compute deterministic SHA-256 parameter hashes regardless of key order', () => {
    const hash1 = computeParamsHash({ a: 'foo', b: 'bar' });
    const hash2 = computeParamsHash({ b: 'bar', a: 'foo' });
    assert.equal(hash1, hash2, 'Parameter hash must be independent of key insertion order');
  });
});

describe('Suite 4: Proposal State Machine & Editing Invalidation (Appendix B.2)', () => {
  let remediationService;

  before(() => {
    const simExecutor = new SimulatedExecutor();
    const demoExecutor = new DemoExecutor();
    const verifService = new VerificationService();
    remediationService = new RemediationService(simExecutor, demoExecutor, verifService);
  });

  test('should create proposal in pending_approval and transition to approved', () => {
    const proposal = remediationService.createProposal(
      {
        incidentId: 'inc-test-01',
        actionType: 'restart_demo_service',
        target: 'checkout-api',
        params: { service: 'checkout-api' },
        risk: 'low',
        preconditions: [{ check: 'Service exists', required: true, passed: true }],
        rollbackPlan: { action: 'restart_demo_service', risk: 'low', steps: ['Verify process'] },
        rationale: 'Clear connection saturation',
        expectedOutcome: 'Error rate drops below 1%',
      },
      { id: 'user-responder', email: 'resp@test.com', role: 'responder' }
    );

    assert.equal(proposal.status, 'pending_approval');
    assert.equal(proposal.version, 1);

    // Approve proposal
    const approval = remediationService.approveProposal(
      proposal.id,
      { proposalVersion: 1, reason: 'Approved by lead operator.' },
      { id: 'user-operator', email: 'op@test.com', role: 'operator' }
    );

    assert.equal(approval.proposalVersion, 1);
    assert.equal(approval.decision, 'approved');

    const updatedProp = remediationService.getProposal(proposal.id);
    assert.equal(updatedProp.status, 'approved');
  });

  test('editing a proposal must increment proposal_version and invalidate prior approvals', () => {
    const prop = remediationService.getProposal('prop-canonical-checkout');

    // Approve version 1
    remediationService.approveProposal(
      prop.id,
      { proposalVersion: 1, reason: 'First approval' },
      { id: 'user-op', email: 'op@test.com', role: 'operator' }
    );

    assert.equal(remediationService.getProposal(prop.id).status, 'approved');

    // Edit proposal -> Spec Appendix B.2: increments proposal_version, invalidates approvals
    const modified = remediationService.updateProposal(
      prop.id,
      { rationale: 'Updated rationale with additional risk context.' },
      { id: 'user-resp', email: 'resp@test.com', role: 'responder' }
    );

    assert.equal(modified.version, 2, 'Version must increment to 2');
    assert.equal(modified.status, 'pending_approval', 'Status must return to pending_approval');

    // Stale version approval attempt for version 1 must fail with conflict
    assert.throws(() => {
      remediationService.approveProposal(
        prop.id,
        { proposalVersion: 1, reason: 'Stale approval attempt' },
        { id: 'user-op', email: 'op@test.com', role: 'operator' }
      );
    }, /Approval version mismatch/);

    // Re-approving version 2 succeeds
    const newApproval = remediationService.approveProposal(
      prop.id,
      { proposalVersion: 2, reason: 'Approved revised version 2.' },
      { id: 'user-op', email: 'op@test.com', role: 'operator' }
    );
    assert.equal(newApproval.proposalVersion, 2);
  });
});

describe('Suite 5: Role-Based Access Control & Negative Security Paths (Spec §15, §24)', () => {
  let remediationService;

  before(() => {
    const simExecutor = new SimulatedExecutor();
    const demoExecutor = new DemoExecutor();
    const verifService = new VerificationService();
    remediationService = new RemediationService(simExecutor, demoExecutor, verifService);
  });

  test('public viewer role cannot create, approve, or execute remediation', async () => {
    const viewerContext = { id: 'viewer-user', email: 'viewer@test.com', role: 'viewer' };

    assert.throws(() => {
      remediationService.createProposal(
        {
          incidentId: 'inc-01',
          actionType: 'restart_demo_service',
          target: 'checkout-api',
          params: { service: 'checkout-api' },
          risk: 'low',
          preconditions: [],
          rollbackPlan: { action: 'restart', risk: 'low', steps: [] },
          rationale: 'test',
          expectedOutcome: 'test',
        },
        viewerContext
      );
    }, /Public viewer role is not authorized/);

    assert.throws(() => {
      remediationService.approveProposal(
        'prop-canonical-checkout',
        { proposalVersion: 1, reason: 'Viewer approval' },
        viewerContext
      );
    }, /Public viewer role is strictly prohibited/);

    await assert.rejects(async () => {
      await remediationService.executeRemediation(
        'prop-canonical-checkout',
        { proposalVersion: 1 },
        viewerContext
      );
    }, /Public viewer role cannot execute remediation/);
  });

  test('AI agent identities can never approve remediation proposals', () => {
    const agentContext = { id: 'agent-langgraph', email: 'agent@sentinelops.local', role: 'admin', isAgent: true };

    assert.throws(() => {
      remediationService.approveProposal(
        'prop-canonical-checkout',
        { proposalVersion: 1, reason: 'Autonomous AI approval' },
        agentContext
      );
    }, /AI agent identities can never approve/);
  });
});

describe('Suite 6: SimulatedExecutor Network Isolation & Execution Mode Lock (ADR-006)', () => {
  test('SimulatedExecutor class must possess ZERO network client or HTTP write dependencies', () => {
    const filePath = path.resolve('services/api/src/remediation/simulated-executor.service.ts');
    const code = fs.readFileSync(filePath, 'utf8');

    assert.ok(!code.includes("import http from 'http'"), 'Must not import native http');
    assert.ok(!code.includes("import https from 'https'"), 'Must not import native https');
    assert.ok(!code.includes('axios'), 'Must not import axios');
    assert.ok(!code.includes('fetch('), 'Must not call fetch');
    assert.ok(!code.includes('net.'), 'Must not import net socket library');
  });

  test('should execute simulated remediation with synthetic telemetry effect metadata', async () => {
    const executor = new SimulatedExecutor();
    const outcome = await executor.execute(
      'restart_demo_service',
      'checkout-api',
      { service: 'checkout-api' },
      'exec-test-101'
    );

    assert.equal(outcome.success, true);
    assert.equal(outcome.mode, 'simulate');
    assert.ok(outcome.logs.some((l) => l.includes('REMEDIATION_EXECUTION_MODE=simulate')));
    assert.equal(outcome.syntheticTelemetryEffect.service, 'checkout-api');
    assert.equal(outcome.syntheticTelemetryEffect.expectedMetricChange, 'error_rate_drop');
  });
});

describe('Suite 7: Deterministic Post-Action Verification Algorithm (Feature 9, Appendix B.5)', () => {
  let verificationService;

  before(() => {
    verificationService = new VerificationService();
  });

  test('returns IMPROVED when post-window samples recover below alert threshold and ceiling', () => {
    const result = verificationService.evaluateRecovery({
      executionId: 'exec-1',
      proposalId: 'prop-1',
      incidentId: 'inc-1',
      targetService: 'checkout-api',
      actionType: 'restart_demo_service',
      baselineMetric: 0.1,
      alertThreshold: 1.0,
      postExecutionSamples: [0.12, 0.08, 0.11], // 3 healthy samples
    });

    assert.equal(result.outcome, 'IMPROVED');
    assert.equal(result.isConclusive, true);
    assert.ok(result.explanation.includes('recovery confirmed'));
  });

  test('returns NOT_IMPROVED when post-window samples remain above alert threshold', () => {
    const result = verificationService.evaluateRecovery({
      executionId: 'exec-2',
      proposalId: 'prop-1',
      incidentId: 'inc-1',
      targetService: 'checkout-api',
      actionType: 'restart_demo_service',
      baselineMetric: 0.1,
      alertThreshold: 1.0,
      postExecutionSamples: [2.5, 3.1, 2.8], // Samples remain elevated
    });

    assert.equal(result.outcome, 'NOT_IMPROVED');
    assert.equal(result.isConclusive, true);
    assert.ok(result.explanation.includes('remains above alert threshold'));
  });

  test('returns UNKNOWN with isConclusive=false when sample count is insufficient', () => {
    const result = verificationService.evaluateRecovery({
      executionId: 'exec-3',
      proposalId: 'prop-1',
      incidentId: 'inc-1',
      targetService: 'checkout-api',
      actionType: 'restart_demo_service',
      baselineMetric: 0.1,
      alertThreshold: 1.0,
      postExecutionSamples: [0.08], // Only 1 sample (< 3)
      minSamplesRequired: 3,
    });

    assert.equal(result.outcome, 'UNKNOWN');
    assert.equal(result.isConclusive, false);
    assert.ok(result.explanation.includes('Insufficient telemetry samples'));
  });

  test('returns UNKNOWN when telemetry data source reports an error', () => {
    const result = verificationService.evaluateRecovery({
      executionId: 'exec-4',
      proposalId: 'prop-1',
      incidentId: 'inc-1',
      targetService: 'checkout-api',
      actionType: 'restart_demo_service',
      baselineMetric: 0.1,
      alertThreshold: 1.0,
      postExecutionSamples: [0.05, 0.06, 0.05],
      dataSourceError: true, // Data source unavailable
    });

    assert.equal(result.outcome, 'UNKNOWN');
    assert.equal(result.isConclusive, false);
    assert.ok(result.explanation.includes('data source returned error'));
  });
});

describe('Suite 8: Zero-Secrets Scan Across Milestone Files', () => {
  test('zero secrets present in newly introduced or updated files', () => {
    const filesToScan = [
      'packages/contracts/src/runbooks.ts',
      'packages/contracts/src/remediation.ts',
      'services/api/src/remediation/action-catalog.ts',
      'services/api/src/remediation/simulated-executor.service.ts',
      'services/api/src/remediation/demo-executor.service.ts',
      'services/api/src/remediation/verification.service.ts',
      'services/api/src/remediation/remediation.service.ts',
      'services/api/src/remediation/remediation.controller.ts',
      'services/api/src/runbooks/runbooks.service.ts',
      'services/api/src/runbooks/runbooks.controller.ts',
      'database/migrations/008_remediation_and_runbooks_enhancements.sql',
      'database/seeds/002_runbooks_and_similar_incidents.sql',
      'docs/remediation.md',
      'docs/runbooks-guide.md',
      'docs/team/runbook-remediation-handoff.md',
    ];

    const secretPatterns = [
      /ghp_[A-Za-z0-9_]{30,}/,
      /github_pat_[A-Za-z0-9_]{30,}/,
      /sk-[A-Za-z0-9_-]{20,}/,
      /AKIA[0-9A-Z]{16}/,
      /-----BEGIN RSA PRIVATE KEY-----/,
      /-----BEGIN OPENSSH PRIVATE KEY-----/,
    ];

    for (const file of filesToScan) {
      if (fs.existsSync(file)) {
        const content = fs.readFileSync(file, 'utf8');
        for (const pattern of secretPatterns) {
          assert.ok(!pattern.test(content), `Secret detected in ${file}`);
        }
      }
    }
  });
});

