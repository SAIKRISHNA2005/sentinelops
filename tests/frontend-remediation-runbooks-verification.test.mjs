/**
 * Automated Verification Suite: Frontend Runbooks, Similar Incidents & Safe Remediation UI
 * Traceability: Spec Feature 7, Feature 8, Feature 9, Feature 11, Appendix B.2, B.5, C, J, ADR-006, WCAG 2.1 AA
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

describe('Suite 1: Remediation Review Panel & Role-Gated Approvals (Feature 8, Appendix B.2)', () => {
  it('should verify all required remediation component files exist', () => {
    const requiredFiles = [
      'apps/web/components/remediation/ActionGateButton.tsx',
      'apps/web/components/remediation/RemediationReviewPanel.tsx',
      'apps/web/components/remediation/VerificationResultsCard.tsx',
      'apps/web/components/remediation/index.ts',
      'apps/web/lib/remediation-fixtures.ts',
    ];

    for (const relPath of requiredFiles) {
      const fullPath = path.join(rootDir, relPath);
      assert.ok(fs.existsSync(fullPath), `File must exist: ${relPath}`);
      const content = fs.readFileSync(fullPath, 'utf8');
      assert.ok(content.length > 50, `File ${relPath} should have substantive content`);
    }
  });

  it('should verify RemediationReviewPanel implements role gating and state controls', () => {
    const panelPath = path.join(rootDir, 'apps/web/components/remediation/RemediationReviewPanel.tsx');
    const content = fs.readFileSync(panelPath, 'utf8');

    // State handling
    const expectedStates = ['proposed', 'pending_approval', 'approved', 'executing', 'simulated', 'rejected'];
    for (const st of expectedStates) {
      assert.ok(content.includes(`'${st}'`), `Panel must handle state '${st}'`);
    }

    // Role-based gating
    assert.ok(content.includes('userRole === \'viewer\''), 'Must identify viewer role');
    assert.ok(content.includes('viewer-restriction-banner'), 'Must include viewer restriction banner');
    assert.ok(content.includes('Public Viewer Boundary'), 'Must cite public viewer boundary Spec §24.2');

    // Controls
    assert.ok(content.includes('approve-action-btn'), 'Must include approve button');
    assert.ok(content.includes('reject-action-btn'), 'Must include reject button');
    assert.ok(content.includes('execute-action-btn'), 'Must include execute button');
  });

  it('should verify live countdown timer and cryptographic hash display', () => {
    const panelPath = path.join(rootDir, 'apps/web/components/remediation/RemediationReviewPanel.tsx');
    const content = fs.readFileSync(panelPath, 'utf8');

    assert.ok(content.includes('countdown-timer'), 'Must display countdown timer element');
    assert.ok(content.includes('proposal.paramsHash'), 'Must bind and display parameters hash');
    assert.ok(content.includes('proposal.preconditions'), 'Must render safety preconditions checklist');
    assert.ok(content.includes('proposal.rollbackPlan'), 'Must display automated rollback protocol');
  });
});

describe('Suite 2: Two-Step Execution Confirmation & Simulation Mode Transparency (ADR-006)', () => {
  it('should enforce explicit confirmation checkbox before simulation execution', () => {
    const panelPath = path.join(rootDir, 'apps/web/components/remediation/RemediationReviewPanel.tsx');
    const content = fs.readFileSync(panelPath, 'utf8');

    assert.ok(content.includes('confirm-simulation-checkbox'), 'Must provide confirmation checkbox');
    assert.ok(content.includes('SIMULATION MODE — ZERO CLOUD MUTATION'), 'Must display simulation mode badge');
    assert.ok(content.includes('confirm-execute-btn'), 'Must provide execute confirm button');
    assert.ok(content.includes('disabled={!confirmCheckbox'), 'Execute button must be disabled until checkbox is checked');
  });

  it('should verify fallback remediation proposals provide valid fixtures', async () => {
    const fixturePath = path.join(rootDir, 'apps/web/lib/remediation-fixtures.ts');
    const content = fs.readFileSync(fixturePath, 'utf8');

    assert.ok(content.includes('FALLBACK_REMEDIATION_PROPOSALS'), 'Must export FALLBACK_REMEDIATION_PROPOSALS');
    assert.ok(content.includes('restart_demo_service'), 'Must include restart_demo_service fixture');
    assert.ok(content.includes('rollback_demo_deployment'), 'Must include rollback_demo_deployment fixture');
  });
});

describe('Suite 3: Deterministic Post-Action Verification Card (Feature 9, Appendix B.5)', () => {
  it('should verify VerificationResultsCard renders outcome styles and delta comparison', () => {
    const cardPath = path.join(rootDir, 'apps/web/components/remediation/VerificationResultsCard.tsx');
    const content = fs.readFileSync(cardPath, 'utf8');

    assert.ok(content.includes('IMPROVED'), 'Must support IMPROVED outcome');
    assert.ok(content.includes('NOT_IMPROVED'), 'Must support NOT_IMPROVED outcome');
    assert.ok(content.includes('UNKNOWN'), 'Must support UNKNOWN outcome');
    assert.ok(content.includes('sampleCount'), 'Must display sample count N=3');
    assert.ok(content.includes('Deterministic Guardrail'), 'Must explain deterministic guardrail');
    assert.ok(content.includes('200 OK') && content.includes('treated as proof'), 'Must affirm 200 OK is not proof');
  });
});

describe('Suite 4: Runbooks Console, Category Filters & Search (Feature 7, Appendix J)', () => {
  it('should verify all required runbook component files exist', () => {
    const requiredFiles = [
      'apps/web/components/runbooks/RunbooksConsole.tsx',
      'apps/web/components/runbooks/RunbookDetailModal.tsx',
      'apps/web/components/runbooks/SimilarIncidentsPanel.tsx',
      'apps/web/components/runbooks/index.ts',
      'apps/web/lib/runbook-fixtures.ts',
      'apps/web/app/runbooks/page.tsx',
    ];

    for (const relPath of requiredFiles) {
      const fullPath = path.join(rootDir, relPath);
      assert.ok(fs.existsSync(fullPath), `File must exist: ${relPath}`);
      const content = fs.readFileSync(fullPath, 'utf8');
      assert.ok(content.length > 50, `File ${relPath} should have substantive content`);
    }
  });

  it('should implement category filters and search bar in RunbooksConsole', () => {
    const consolePath = path.join(rootDir, 'apps/web/components/runbooks/RunbooksConsole.tsx');
    const content = fs.readFileSync(consolePath, 'utf8');

    const expectedCategories = ['database', 'networking', 'deployment', 'incident_response', 'queue', 'performance'];
    for (const cat of expectedCategories) {
      assert.ok(content.includes(`'${cat}'`), `Console must filter by category '${cat}'`);
    }

    assert.ok(content.includes('runbook-search-input'), 'Must provide search input');
    assert.ok(content.includes('no-runbooks-found'), 'Must provide empty state for 0 search matches');
    assert.ok(content.includes('No Relevant Runbook Found'), 'Must display clear empty state title');
  });
});

describe('Suite 5: Runbook Detail Modal & Immutable Version Inspection (Feature 7, Appendix J)', () => {
  it('should render all 5 canonical SOP sections and version diff capabilities', () => {
    const modalPath = path.join(rootDir, 'apps/web/components/runbooks/RunbookDetailModal.tsx');
    const content = fs.readFileSync(modalPath, 'utf8');

    assert.ok(content.includes('1. Observable Symptoms'), 'Must include 1. Observable Symptoms');
    assert.ok(content.includes('2. Diagnostic Run Steps'), 'Must include 2. Diagnostic Run Steps');
    assert.ok(content.includes('3. Mitigation & Remediation Procedures'), 'Must include 3. Mitigation & Remediation Procedures');
    assert.ok(content.includes('4. Rollback Protocol'), 'Must include 4. Rollback Protocol');
    assert.ok(content.includes('5. Escalation Matrix'), 'Must include 5. Escalation Matrix');

    assert.ok(content.includes('runbook-version-select'), 'Must provide version history select dropdown');
    assert.ok(content.includes('toggle-diff-btn'), 'Must provide version diff button');
  });

  it('should verify 6 canonical runbooks pre-seeded in fallback fixtures', () => {
    const fixturePath = path.join(rootDir, 'apps/web/lib/runbook-fixtures.ts');
    const content = fs.readFileSync(fixturePath, 'utf8');

    assert.ok(content.includes('sop-001-postgres-pool-exhaustion'), 'Must seed SOP-001');
    assert.ok(content.includes('sop-002-redis-memory-eviction'), 'Must seed SOP-002');
    assert.ok(content.includes('sop-003-ingress-504-timeout'), 'Must seed SOP-003');
    assert.ok(content.includes('sop-004-worker-deadlock-backlog'), 'Must seed SOP-004');
    assert.ok(content.includes('sop-005-payment-webhook-failure'), 'Must seed SOP-005');
    assert.ok(content.includes('sop-006-canary-rollback'), 'Must seed SOP-006');
  });
});

describe('Suite 6: Similar Incidents Panel & Prior Resolution Worked/Unworked Tracking (Feature 11)', () => {
  it('should render similar historical incidents with prior resolution worked flags and disclaimer', () => {
    const panelPath = path.join(rootDir, 'apps/web/components/runbooks/SimilarIncidentsPanel.tsx');
    const content = fs.readFileSync(panelPath, 'utf8');

    assert.ok(content.includes('similar-incidents-panel'), 'Must define similar incidents container');
    assert.ok(content.includes('similar-incidents-disclaimer'), 'Must render analytical disclaimer');
    assert.ok(content.includes('Historical similarity does not guarantee current causation'), 'Must warn about similarity vs causation');
    assert.ok(content.includes('RESOLUTION WORKED'), 'Must support positive resolution worked status');
    assert.ok(content.includes('RESOLUTION FAILED / INEFFECTIVE'), 'Must support negative resolution status');
  });

  it('should verify fallback similar incidents include worked=false example', () => {
    const fixturePath = path.join(rootDir, 'apps/web/lib/runbook-fixtures.ts');
    const content = fs.readFileSync(fixturePath, 'utf8');

    assert.ok(content.includes('INC-2026-0810'), 'Must include INC-2026-0810');
    assert.ok(content.includes('resolutionWorked: false'), 'Must include worked=false historical example');
  });
});

describe('Suite 7: Navigation & Incident Detail Page Integration', () => {
  it('should verify Navbar includes active Runbooks navigation link', () => {
    const navbarPath = path.join(rootDir, 'apps/web/components/navigation/Navbar.tsx');
    const content = fs.readFileSync(navbarPath, 'utf8');

    assert.ok(content.includes('href="/runbooks"'), 'Navbar must link to /runbooks');
    assert.ok(content.includes('Runbooks'), 'Navbar must display Runbooks label');
  });

  it('should verify Incident Detail Page embeds Remediation and Similar Incidents panels', () => {
    const pagePath = path.join(rootDir, 'apps/web/app/incidents/[id]/page.tsx');
    const content = fs.readFileSync(pagePath, 'utf8');

    assert.ok(content.includes('SimilarIncidentsPanel'), 'Incident page must render SimilarIncidentsPanel');
    assert.ok(content.includes('RemediationReviewPanel'), 'Incident page must render RemediationReviewPanel');
    assert.ok(content.includes('handleApproveProposal'), 'Incident page must implement approve handler');
    assert.ok(content.includes('handleExecuteProposal'), 'Incident page must implement execute handler');
  });
});

describe('Suite 8: Zero Secrets Scan Across Milestone Files', () => {
  it('should ensure zero API keys or secrets exist in frontend files', () => {
    const filesToScan = [
      'apps/web/components/remediation/RemediationReviewPanel.tsx',
      'apps/web/components/remediation/VerificationResultsCard.tsx',
      'apps/web/components/remediation/index.ts',
      'apps/web/components/runbooks/RunbooksConsole.tsx',
      'apps/web/components/runbooks/RunbookDetailModal.tsx',
      'apps/web/components/runbooks/SimilarIncidentsPanel.tsx',
      'apps/web/components/runbooks/index.ts',
      'apps/web/lib/remediation-fixtures.ts',
      'apps/web/lib/runbook-fixtures.ts',
      'apps/web/app/runbooks/page.tsx',
    ];

    const secretPatterns = [
      /AIza[0-9A-Za-z-_]{35}/,
      /sk-ant-[0-9A-Za-z-_]{30,}/,
      /ghp_[0-9A-Za-z]{36}/,
      /Bearer\s+ey[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/,
      /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/,
    ];

    for (const relPath of filesToScan) {
      const fullPath = path.join(rootDir, relPath);
      if (!fs.existsSync(fullPath)) continue;
      const content = fs.readFileSync(fullPath, 'utf8');

      for (const pattern of secretPatterns) {
        assert.ok(!pattern.test(content), `Secret pattern detected in ${relPath}`);
      }
    }
  });
});
