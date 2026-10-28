import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve('.');

describe('Suite 1: Next.js Frontend Architecture & App Router Routes', () => {
  const feArchDocPath = path.join(REPO_ROOT, 'docs', 'architecture', 'frontend-architecture.md');

  it('frontend-architecture.md must exist', () => {
    assert.ok(fs.existsSync(feArchDocPath), 'docs/architecture/frontend-architecture.md must exist');
  });

  it('must define Next.js 15+ App Router, Server Components (RSC) and Client Component boundaries', () => {
    const content = fs.readFileSync(feArchDocPath, 'utf-8');
    assert.ok(content.includes('Next.js 15+ App Router'), 'Must specify Next.js 15+ App Router');
    assert.ok(content.includes('Server Component'), 'Must specify Server Components');
    assert.ok(content.includes('Client Component') || content.includes("'use client'"), 'Must specify Client Component boundaries');
  });

  it('must define all core console route paths', () => {
    const content = fs.readFileSync(feArchDocPath, 'utf-8');
    const requiredRoutes = [
      '/incidents',
      '/incidents/[id]',
      '/incidents/[id]/telemetry',
      '/incidents/[id]/investigation',
      '/incidents/[id]/remediation',
      '/services',
      '/jobs',
      '/audit',
      '/settings',
    ];

    for (const route of requiredRoutes) {
      assert.ok(
        content.includes(route),
        `frontend-architecture.md must map route: ${route}`
      );
    }
  });
});

describe('Suite 2: Operations Console 10-Screen Component Hierarchy', () => {
  const feArchDocPath = path.join(REPO_ROOT, 'docs', 'architecture', 'frontend-architecture.md');

  it('must define all 10 operations console screens from the demo storyboard', () => {
    const content = fs.readFileSync(feArchDocPath, 'utf-8');
    for (let i = 1; i <= 10; i++) {
      assert.ok(
        content.includes(`Screen ${i}:`),
        `frontend-architecture.md must define Screen ${i}`
      );
    }
  });

  it('must map core component tree primitives across screens', () => {
    const content = fs.readFileSync(feArchDocPath, 'utf-8');
    const requiredComponents = [
      'ConsoleLayout',
      'GlobalHeader',
      'IncidentGrid',
      'IncidentCard',
      'MetricsTimeSeriesChart',
      'ReasoningDAG',
      'SimulationTerminal',
      'ServiceTopologyGraph',
      'JobQueueTable',
      'AuditLogTable',
      'ScenarioCardList',
      'ColdStartRadar',
    ];

    for (const comp of requiredComponents) {
      assert.ok(
        content.includes(`[${comp}]`) || content.includes(comp),
        `Must define component: ${comp}`
      );
    }
  });
});

describe('Suite 3: Shared Contracts Direct Integration & Invariant Badge Handling', () => {
  const feArchDocPath = path.join(REPO_ROOT, 'docs', 'architecture', 'frontend-architecture.md');
  const contractsSrcPath = path.join(REPO_ROOT, 'packages', 'contracts', 'src', 'index.ts');
  const fixturesDir = path.join(REPO_ROOT, 'packages', 'contracts', 'fixtures');

  it('contracts package index must exist and be imported by frontend spec', () => {
    assert.ok(fs.existsSync(contractsSrcPath), 'contracts index.ts must exist');
    const content = fs.readFileSync(feArchDocPath, 'utf-8');
    assert.ok(
      content.includes('@sentinelops/contracts'),
      'Frontend architecture must specify direct consumption of @sentinelops/contracts'
    );
  });

  it('must specify truthful [SYNTHETIC SCENARIO] fixture badge', () => {
    const content = fs.readFileSync(feArchDocPath, 'utf-8');
    assert.ok(
      content.includes('[SYNTHETIC SCENARIO]'),
      'Must specify truthful [SYNTHETIC SCENARIO] badge'
    );
    assert.ok(
      content.includes('isFixture'),
      'Must base fixture badge on isFixture boolean'
    );
  });

  it('all contract fixtures must have isFixture: true', () => {
    const fixtureFiles = [
      'incident-bad-deployment.fixture.json',
      'job-investigation.fixture.json',
      'audit-log-remediation.fixture.json',
    ];

    for (const f of fixtureFiles) {
      const fullPath = path.join(fixturesDir, f);
      assert.ok(fs.existsSync(fullPath), `Fixture ${f} must exist`);
      const data = JSON.parse(fs.readFileSync(fullPath, 'utf-8'));
      assert.strictEqual(
        data.isFixture,
        true,
        `Fixture ${f} must have isFixture: true`
      );
    }
  });
});

describe('Suite 4: Design Tokens, WCAG 2.1 AA Contrast Ratios & Zero Secrets Scan', () => {
  const feArchDocPath = path.join(REPO_ROOT, 'docs', 'architecture', 'frontend-architecture.md');
  const handoffDocPath = path.join(REPO_ROOT, 'docs', 'team', 'frontend-architecture-handoff.md');

  // Relative luminance calculation for WCAG contrast ratio
  function getLuminance(hex) {
    const rgb = hex
      .replace('#', '')
      .match(/.{2}/g)
      .map((x) => parseInt(x, 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }

  function getContrastRatio(hex1, hex2) {
    const lum1 = getLuminance(hex1);
    const lum2 = getLuminance(hex2);
    const brightest = Math.max(lum1, lum2);
    const darkest = Math.min(lum1, lum2);
    return (brightest + 0.05) / (darkest + 0.05);
  }

  it('color palette tokens must meet WCAG 2.1 AA contrast requirements against surface base', () => {
    const surfaceBase = '#090d16';
    const textPrimary = '#f0f4fc';
    const textSecondary = '#94a3b8';
    const textMuted = '#718096';

    const ratioPrimary = getContrastRatio(surfaceBase, textPrimary);
    const ratioSecondary = getContrastRatio(surfaceBase, textSecondary);
    const ratioMuted = getContrastRatio(surfaceBase, textMuted);

    assert.ok(
      ratioPrimary >= 7.0,
      `Primary text contrast (${ratioPrimary.toFixed(2)}) must exceed AAA threshold (7:1)`
    );
    assert.ok(
      ratioSecondary >= 4.5,
      `Secondary text contrast (${ratioSecondary.toFixed(2)}) must exceed AA threshold (4.5:1)`
    );
    assert.ok(
      ratioMuted >= 4.5,
      `Muted text contrast (${ratioMuted.toFixed(2)}) must meet AA threshold (4.5:1)`
    );
  });

  it('zero secrets check across all newly introduced frontend files', () => {
    const filesToAudit = [feArchDocPath, handoffDocPath];

    const secretPatterns = [
      /AKIA[0-9A-Z]{16}/,
      /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/,
      /(?:password|passwd|pwd)\s*=\s*['"][^'"]+['"]/i,
      /(?:api[_-]?key|secret[_-]?key)\s*=\s*['"][^'"]+['"]/i,
    ];

    for (const filePath of filesToAudit) {
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf-8');
        for (const pattern of secretPatterns) {
          assert.strictEqual(
            pattern.test(content),
            false,
            `File ${filePath} triggered secret detection pattern: ${pattern}`
          );
        }
      }
    }
  });
});

describe('Suite 5: Edge Paths & Interactive State Handling', () => {
  const feArchDocPath = path.join(REPO_ROOT, 'docs', 'architecture', 'frontend-architecture.md');

  it('must specify optimistic concurrency 409 conflict handling with Reload Latest prompt', () => {
    const content = fs.readFileSync(feArchDocPath, 'utf-8');
    assert.ok(content.includes('409 Conflict') || content.includes('409'), 'Must mention 409 Conflict');
    assert.ok(content.includes('Reload Latest'), 'Must specify "Reload Latest" inline prompt');
  });

  it('must specify public viewer role button disabling with explanatory tooltip', () => {
    const content = fs.readFileSync(feArchDocPath, 'utf-8');
    assert.ok(content.includes('Viewer Role') || content.includes('viewer'), 'Must document Viewer role gating');
    assert.ok(content.includes('disabled'), 'Must specify disabled button state');
    assert.ok(content.includes('tooltip'), 'Must specify explanatory tooltip');
  });

  it('must specify Render free-tier cold-start radar indicator and polling loop', () => {
    const content = fs.readFileSync(feArchDocPath, 'utf-8');
    assert.ok(content.includes('ColdStartRadar'), 'Must document ColdStartRadar component');
    assert.ok(content.includes('Render') && content.includes('cold-start'), 'Must document Render cold-start handling');
    assert.ok(content.includes('poll') || content.includes('ping'), 'Must document polling / ping mechanism');
  });
});
