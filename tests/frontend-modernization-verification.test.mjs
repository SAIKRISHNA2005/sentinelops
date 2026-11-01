import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

describe('Suite 1: Design Tokens & CSS Variable Fills in globals.css', () => {
  it('globals.css must define complete obsidian surface and accent variables', () => {
    const cssPath = path.join(REPO_ROOT, 'apps', 'web', 'app', 'globals.css');
    assert.ok(fs.existsSync(cssPath), 'apps/web/app/globals.css must exist');

    const content = fs.readFileSync(cssPath, 'utf8');
    assert.ok(content.includes('--surface-base: #090d16'), 'Must declare --surface-base obsidian token');
    assert.ok(content.includes('--surface-surface: #0f1422'), 'Must declare --surface-surface card background');
    assert.ok(content.includes('--surface-raised: #151b2d'), 'Must declare --surface-raised interactive background');
    assert.ok(content.includes('--surface-sunken: #05080e'), 'Must declare --surface-sunken input background');
    assert.ok(content.includes('--border-subtle:'), 'Must declare --border-subtle border token');
    assert.ok(content.includes('--accent-primary: #38bdf8'), 'Must declare --accent-primary brand token');
    assert.ok(content.includes('--status-mitigated: #10b981'), 'Must declare --status-mitigated status token');
  });

  it('globals.css must define glassmorphism and tabular numeric styles', () => {
    const cssPath = path.join(REPO_ROOT, 'apps', 'web', 'app', 'globals.css');
    const content = fs.readFileSync(cssPath, 'utf8');

    assert.ok(content.includes('.glass-panel'), 'Must define .glass-panel utility');
    assert.ok(content.includes('.glass-card-interactive'), 'Must define .glass-card-interactive utility');
    assert.ok(content.includes('font-variant-numeric: tabular-nums'), 'Must define tabular numbers');
  });
});

describe('Suite 2: Mission Control Welcome & Demo Access Gateway', () => {
  it('MissionControlGateway must render 3 evaluation personas and 3-step walkthrough', () => {
    const gatewayPath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'dashboard', 'MissionControlGateway.tsx');
    assert.ok(fs.existsSync(gatewayPath), 'MissionControlGateway.tsx must exist');

    const content = fs.readFileSync(gatewayPath, 'utf8');
    assert.ok(content.includes('PUBLIC VIEWER'), 'Must define Public Viewer persona');
    assert.ok(content.includes('INCIDENT RESPONDER'), 'Must define Incident Responder persona');
    assert.ok(content.includes('PLATFORM ADMIN'), 'Must define Platform Admin persona');
    assert.ok(content.includes('Step 1: Choose Evaluation Persona'), 'Must explain Step 1');
    assert.ok(content.includes('Step 2: Trigger Failure Scenario'), 'Must explain Step 2');
    assert.ok(content.includes('Step 3: Investigate & Remediate'), 'Must explain Step 3');
  });

  it('HomePage must support viewMode switching between gateway and operational dashboard', () => {
    const homePath = path.join(REPO_ROOT, 'apps', 'web', 'app', 'page.tsx');
    assert.ok(fs.existsSync(homePath), 'page.tsx must exist');

    const content = fs.readFileSync(homePath, 'utf8');
    assert.ok(content.includes('MissionControlGateway'), 'Must integrate MissionControlGateway');
    assert.ok(content.includes('InteractiveChaosDock'), 'Must integrate InteractiveChaosDock');
    assert.ok(content.includes('viewMode'), 'Must manage viewMode state');
  });
});

describe('Suite 3: Interactive Chaos & Fault Injector Dock', () => {
  it('InteractiveChaosDock must define 3 real chaos scenarios with impact metrics', () => {
    const chaosPath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'scenarios', 'InteractiveChaosDock.tsx');
    assert.ok(fs.existsSync(chaosPath), 'InteractiveChaosDock.tsx must exist');

    const content = fs.readFileSync(chaosPath, 'utf8');
    assert.ok(content.includes('INC-0001'), 'Must include INC-0001 checkout connection leak');
    assert.ok(content.includes('INC-0002'), 'Must include INC-0002 payment gateway circuit breaker');
    assert.ok(content.includes('INC-0003'), 'Must include INC-0003 inventory cache stampede');
    assert.ok(content.includes('Inject This Fault') || content.includes('Inject Fault'), 'Must provide interactive injection button');
  });
});

describe('Suite 4: Navigation Breadcrumbs & Next Recommended Action Engine', () => {
  it('Breadcrumbs component must render accessible semantic list', () => {
    const breadcrumbPath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'navigation', 'Breadcrumbs.tsx');
    assert.ok(fs.existsSync(breadcrumbPath), 'Breadcrumbs.tsx must exist');

    const content = fs.readFileSync(breadcrumbPath, 'utf8');
    assert.ok(content.includes('aria-label="Breadcrumb"'), 'Must have aria-label="Breadcrumb"');
    assert.ok(content.includes('COMMAND CENTER'), 'Must root to COMMAND CENTER');
  });

  it('NextActionBanner component must guide user through incident lifecycle', () => {
    const bannerPath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'incidents', 'NextActionBanner.tsx');
    assert.ok(fs.existsSync(bannerPath), 'NextActionBanner.tsx must exist');

    const content = fs.readFileSync(bannerPath, 'utf8');
    assert.ok(content.includes('Acknowledge Incident'), 'Must support open status action');
    assert.ok(content.includes('Automated Multi-Agent Triage'), 'Must support acknowledged status action');
    assert.ok(content.includes('Review Root-Cause'), 'Must support investigating status action');
    assert.ok(content.includes('Verify Service Telemetry Recovery'), 'Must support mitigating status action');
    assert.ok(content.includes('Incident Mitigated Successfully'), 'Must support resolved status action');
  });

  it('Incident detail view must integrate Breadcrumbs and NextActionBanner', () => {
    const incidentDetailPath = path.join(REPO_ROOT, 'apps', 'web', 'app', 'incidents', '[id]', 'page.tsx');
    const content = fs.readFileSync(incidentDetailPath, 'utf8');

    assert.ok(content.includes('<Breadcrumbs'), 'Must render Breadcrumbs component');
    assert.ok(content.includes('<NextActionBanner'), 'Must render NextActionBanner component');
  });
});

describe('Suite 5: Zero Secrets Scan Across Modernized Frontend Files', () => {
  it('must contain zero plaintext credentials or database passwords', () => {
    const filesToScan = [
      path.join(REPO_ROOT, 'apps', 'web', 'app', 'globals.css'),
      path.join(REPO_ROOT, 'apps', 'web', 'app', 'page.tsx'),
      path.join(REPO_ROOT, 'apps', 'web', 'components', 'navigation', 'Breadcrumbs.tsx'),
      path.join(REPO_ROOT, 'apps', 'web', 'components', 'incidents', 'NextActionBanner.tsx'),
      path.join(REPO_ROOT, 'apps', 'web', 'components', 'dashboard', 'MissionControlGateway.tsx'),
      path.join(REPO_ROOT, 'apps', 'web', 'components', 'scenarios', 'InteractiveChaosDock.tsx'),
    ];

    const secretPatterns = [
      /ghp_[A-Za-z0-9]{36}/,
      /gho_[A-Za-z0-9]{36}/,
      /github_pat_[A-Za-z0-9_]{82}/,
      /eyJhbGciOi[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+/, // JWT
      /postgres:\/\/[^:]+:[^@]+@/, // db URI with password
      /AKIA[0-9A-Z]{16}/, // AWS Access Key
    ];

    for (const filePath of filesToScan) {
      if (!fs.existsSync(filePath)) continue;
      const content = fs.readFileSync(filePath, 'utf8');
      for (const pattern of secretPatterns) {
        assert.ok(!pattern.test(content), `File ${path.basename(filePath)} leaked secret matching ${pattern}`);
      }
    }
  });
});

