/**
 * Automated Verification Suite: Frontend AI Investigation UI, Progress Views & Explanation Cards
 * Traceability: Spec §6, §10, §11, §15, Appendix O.3, Appendix Q.3
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

describe('Suite 1: InvestigationLauncher & Public Viewer Action Gate (Spec §10, §24.2)', async () => {
  const launcherPath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'investigation', 'InvestigationLauncher.tsx');

  it('InvestigationLauncher.tsx exists and renders launch controls and confirmation modal', () => {
    assert.ok(fs.existsSync(launcherPath), 'InvestigationLauncher.tsx must exist');
    const content = fs.readFileSync(launcherPath, 'utf-8');
    assert.ok(content.includes('data-testid="investigation-launcher"'), 'Must have launcher testid');
    assert.ok(content.includes('data-testid="launch-investigation-btn"'), 'Must have launch button testid');
    assert.ok(content.includes('Run Autonomous Investigation'), 'Must render launch button label');
    assert.ok(content.includes('Autonomous AI Reliability Investigator'), 'Must render title');
  });

  it('enforces public viewer read-only gate with explicit tooltip and disabled state', () => {
    const content = fs.readFileSync(launcherPath, 'utf-8');
    assert.ok(content.includes('isViewer'), 'Must evaluate viewer role');
    assert.ok(content.includes('disabled={isViewer || isAnalyzing}'), 'Must disable button for viewer');
    assert.ok(
      content.includes('Public Viewer persona is read-only. Switch to'),
      'Must render explanatory role tooltip'
    );
  });
});

describe('Suite 2: InvestigationProgressStepper & Pipeline State Invariants (Spec §6, §10, §11.3)', async () => {
  const stepperPath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'investigation', 'InvestigationProgressStepper.tsx');

  it('InvestigationProgressStepper.tsx exists and renders 4-step pipeline', () => {
    assert.ok(fs.existsSync(stepperPath), 'InvestigationProgressStepper.tsx must exist');
    const content = fs.readFileSync(stepperPath, 'utf-8');
    assert.ok(content.includes('data-testid="investigation-stepper"'), 'Must have stepper testid');
    assert.ok(content.includes('1. Ingest Context'), 'Must render step 1');
    assert.ok(content.includes('2. Correlate Signals'), 'Must render step 2');
    assert.ok(content.includes('3. Formulate Hypotheses'), 'Must render step 3');
    assert.ok(content.includes('4. Ground & Propose'), 'Must render step 4');
  });

  it('implements accessible ARIA live region and degraded state indicator', () => {
    const content = fs.readFileSync(stepperPath, 'utf-8');
    assert.ok(content.includes('role="region"'), 'Must declare region role');
    assert.ok(content.includes('aria-live="polite"'), 'Must have aria-live polite region');
    assert.ok(content.includes('Autonomous Investigation Running...'), 'Must support running state');
    assert.ok(content.includes('Execution Degraded / Deterministic Fallback Active'), 'Must support degraded state');
    assert.ok(content.includes('Investigation Complete'), 'Must support complete state');
  });
});

describe('Suite 3: HypothesisCard & Ranking Score Disclaimer (Spec §11.3, Task 4)', async () => {
  const cardPath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'investigation', 'HypothesisCard.tsx');

  it('HypothesisCard.tsx exists and renders validated, candidate, and refuted status badges', () => {
    assert.ok(fs.existsSync(cardPath), 'HypothesisCard.tsx must exist');
    const content = fs.readFileSync(cardPath, 'utf-8');
    assert.ok(content.includes('data-testid={`hypothesis-card-${hypothesis.id}`}'), 'Must have dynamic testid');
    assert.ok(content.includes('VALIDATED HYPOTHESIS'), 'Must support validated status');
    assert.ok(content.includes('CANDIDATE'), 'Must support candidate status');
    assert.ok(content.includes('REFUTED'), 'Must support refuted status');
    assert.ok(content.includes('★ PRIMARY ROOT CAUSE'), 'Must highlight primary root cause');
  });

  it('embeds subjective ranking score disclaimer in confidence tooltip', () => {
    const content = fs.readFileSync(cardPath, 'utf-8');
    assert.ok(
      content.includes('Subjective ranking score'),
      'Must contain subjective ranking disclaimer'
    );
    assert.ok(
      content.includes('NOT a calibrated statistical probability'),
      'Must explicitly state not a calibrated probability'
    );
  });

  it('renders grounded evidence citations, counter-evidence, and next checks', () => {
    const content = fs.readFileSync(cardPath, 'utf-8');
    assert.ok(content.includes('Grounded Evidence Citations'), 'Must render grounded evidence section');
    assert.ok(content.includes('Refuting / Counter-Evidence'), 'Must render counter-evidence section');
    assert.ok(content.includes('Suggested Next Verification Checks'), 'Must render next checks section');
    assert.ok(content.includes('Suspected Trigger'), 'Must render suspected trigger box');
    assert.ok(content.includes('Recommended Action'), 'Must render recommended action box');
  });
});

describe('Suite 4: InvestigationResultsView & Honest Transparency Invariants (Spec §6, §10, §11.3)', async () => {
  const resultsPath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'investigation', 'InvestigationResultsView.tsx');

  it('InvestigationResultsView.tsx exists and displays summary, hypotheses, and recommendations', () => {
    assert.ok(fs.existsSync(resultsPath), 'InvestigationResultsView.tsx must exist');
    const content = fs.readFileSync(resultsPath, 'utf-8');
    assert.ok(content.includes('data-testid="investigation-results-view"'), 'Must have root testid');
    assert.ok(content.includes('Autonomous Executive Summary'), 'Must render executive summary');
    assert.ok(content.includes('Primary Root Cause Hypothesis'), 'Must render primary hypothesis');
    assert.ok(content.includes('Alternative / Refuted Hypotheses'), 'Must render alternate hypotheses');
    assert.ok(content.includes('Recommended Remediation & Rollback Steps'), 'Must render remediation steps');
  });

  it('truthfully labels deterministic fallbacks and synthetic investigation fixtures', () => {
    const content = fs.readFileSync(resultsPath, 'utf-8');
    assert.ok(
      content.includes('[DETERMINISTIC FALLBACK: RULE-BASED]'),
      'Must label deterministic fallback mode'
    );
    assert.ok(
      content.includes('[SYNTHETIC INVESTIGATION]'),
      'Must truthfully label synthetic investigation fixture'
    );
  });

  it('renders inconclusive warning banner and hallucination stripper active notice', () => {
    const content = fs.readFileSync(resultsPath, 'utf-8');
    assert.ok(content.includes('Investigation Inconclusive: Data Limitations Encountered'), 'Must show inconclusive warning');
    assert.ok(content.includes('Hallucination Stripper Active'), 'Must show hallucination stripper notice');
    assert.ok(content.includes('Investigation Limitations & Observability Boundaries'), 'Must show limitations list');
  });
});

describe('Suite 5: ProviderStatusBanner & Zero Secret Leakage (Spec §11.1, §15)', async () => {
  const providerPath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'investigation', 'ProviderStatusBanner.tsx');

  it('ProviderStatusBanner.tsx exists and displays sanitized provider health and circuit breaker status', () => {
    assert.ok(fs.existsSync(providerPath), 'ProviderStatusBanner.tsx must exist');
    const content = fs.readFileSync(providerPath, 'utf-8');
    assert.ok(content.includes('data-testid="provider-status-banner"'), 'Must have banner testid');
    assert.ok(content.includes('AI Provider Router & Governance'), 'Must render title');
    assert.ok(content.includes('CIRCUIT BREAKER COOLDOWN'), 'Must support cooldown badge');
    assert.ok(content.includes('HEALTHY'), 'Must support healthy badge');
    assert.ok(content.includes('Zero credentials exposed to browser client'), 'Must guarantee zero secret leakage');
  });
});

describe('Suite 6: ApiClient Investigation Extensions & Fallback Resilience (Spec §8, §9)', async () => {
  const apiClientPath = path.join(REPO_ROOT, 'apps', 'web', 'lib', 'api-client.ts');
  const fixturesPath = path.join(REPO_ROOT, 'apps', 'web', 'lib', 'investigation-fixtures.ts');

  it('api-client.ts defines launchInvestigation, getInvestigation, and getProviderSettings', () => {
    assert.ok(fs.existsSync(apiClientPath), 'api-client.ts must exist');
    const content = fs.readFileSync(apiClientPath, 'utf-8');
    assert.ok(content.includes('launchInvestigation('), 'Must define launchInvestigation');
    assert.ok(content.includes('getInvestigation('), 'Must define getInvestigation');
    assert.ok(content.includes('getProviderSettings('), 'Must define getProviderSettings');
  });

  it('investigation-fixtures.ts provides canonical scenario reports and fallback generator', async () => {
    assert.ok(fs.existsSync(fixturesPath), 'investigation-fixtures.ts must exist');
    const { FALLBACK_INVESTIGATION_REPORTS, createFallbackInvestigationReport } = await import(
      '../apps/web/lib/investigation-fixtures.ts'
    );
    assert.ok(FALLBACK_INVESTIGATION_REPORTS['INC-0001'], 'Must have fixture for INC-0001');
    assert.equal(FALLBACK_INVESTIGATION_REPORTS['INC-0001'].status, 'complete');
    assert.ok(FALLBACK_INVESTIGATION_REPORTS['INC-0001'].primaryHypothesis);

    const generated = createFallbackInvestigationReport('uuid-123', 'INC-9999', 'payment-service');
    assert.equal(generated.incidentNumber, 'INC-9999');
    assert.equal(generated.serviceName, 'payment-service');
    assert.ok(generated.hypotheses.length > 0);
  });
});

describe('Suite 7: Zero Secrets Scan Across Frontend Investigation Files (Spec §15, §24)', async () => {
  const filesToScan = [
    path.join(REPO_ROOT, 'apps', 'web', 'components', 'investigation', 'HypothesisCard.tsx'),
    path.join(REPO_ROOT, 'apps', 'web', 'components', 'investigation', 'InvestigationProgressStepper.tsx'),
    path.join(REPO_ROOT, 'apps', 'web', 'components', 'investigation', 'InvestigationLauncher.tsx'),
    path.join(REPO_ROOT, 'apps', 'web', 'components', 'investigation', 'InvestigationResultsView.tsx'),
    path.join(REPO_ROOT, 'apps', 'web', 'components', 'investigation', 'ProviderStatusBanner.tsx'),
    path.join(REPO_ROOT, 'apps', 'web', 'components', 'investigation', 'index.ts'),
    path.join(REPO_ROOT, 'apps', 'web', 'lib', 'investigation-fixtures.ts'),
    path.join(REPO_ROOT, 'apps', 'web', 'lib', 'api-client.ts'),
    path.join(REPO_ROOT, 'apps', 'web', 'app', 'incidents', '[id]', 'page.tsx'),
  ];

  it('zero API keys, private keys, or passwords present in frontend investigation files', () => {
    const forbiddenPatterns = [
      /AKIA[0-9A-Z]{16}/,
      /ghp_[0-9a-zA-Z]{36}/,
      /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
      /sk-or-v1-[0-9a-f]{64}/,
      /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/,
    ];

    for (const filePath of filesToScan) {
      if (!fs.existsSync(filePath)) continue;
      const content = fs.readFileSync(filePath, 'utf-8');
      for (const pattern of forbiddenPatterns) {
        assert.ok(
          !pattern.test(content),
          `File ${filePath} contains forbidden credential pattern ${pattern}`
        );
      }
    }
  });
});
