/**
 * SentinelOps — Phase 00 Frontend & Product Verification Suite
 * 
 * Verifies that all Phase 00 TM2 (Shylesh Kumar) deliverables meet the
 * engineering specification, product journey criteria, wireflow definitions,
 * evidence inventory, acceptance criteria, and zero-secrets security invariants.
 * 
 * Run with: node --test tests/phase-00-frontend-verification.test.mjs
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT_DIR = resolve('.');

describe('Suite 1: Product Documentation Completeness & Structure', () => {
  const productDocs = [
    {
      file: 'docs/product/product-journey.md',
      requiredTerms: [
        'Taylor', 'Alex', 'Jordan', // Personas
        'Stage 1: Trigger & Detection', // Lifecycle stages
        'Stage 2: Telemetry Triage',
        'Stage 3: Bounded AI Investigation',
        'Stage 5: Simulated Remediation Review',
        'Cold-Start', 'Fallback UX'
      ],
    },
    {
      file: 'docs/product/demo-storyboard.md',
      requiredTokens: [
        'Screen 1: Operations Overview',
        'Screen 2: Incident Directory & Search',
        'Screen 3: Incident Workspace',
        'Screen 4: Real-Time AI Investigation Console',
        'Screen 5: Remediation Review & Simulation Panel',
        'Screen 6: Services Directory & Service Detail',
        'Screen 7: Runbook Catalog & Editor',
        'Screen 8: Incident Post-Mortem Reports & Export',
        'Screen 9: Settings, Governance & Integrations Panel',
        'Screen 10: Global UX, Cold-Start & Error Boundaries',
        'JetBrains Mono', 'Inter', 'WCAG 2.1 AA'
      ],
    },
    {
      file: 'docs/product/evidence-inventory.md',
      requiredItems: [
        'EV-001', 'EV-002', 'EV-003', 'EV-004', 'EV-005',
        'EV-006', 'EV-007', 'EV-008', 'EV-009', 'EV-010', 'EV-011',
        'Video A', 'Video B'
      ],
    },
    {
      file: 'docs/product/acceptance-checklist.md',
      requiredItems: [
        'Screen 1: Operations Overview Dashboard',
        'Screen 2: Incident Directory & Search',
        'Screen 3: Incident Workspace',
        'Screen 4: Real-Time AI Investigation Console',
        'Screen 5: Remediation Review & Simulation Panel',
        'E2E-A', 'E2E-B', 'E2E-C', 'E2E-D', 'E2E-E',
        'WCAG 2.1 AA', 'Render Free-Tier Cold-Start'
      ],
    },
  ];

  for (const doc of productDocs) {
    test(`File exists and has substantive content: ${doc.file}`, () => {
      const fullPath = resolve(ROOT_DIR, doc.file);
      assert.ok(existsSync(fullPath), `Expected ${doc.file} to exist on disk`);
      const content = readFileSync(fullPath, 'utf8');
      assert.ok(content.length > 1000, `${doc.file} is too short (<1000 bytes)`);

      const checks = doc.requiredTerms || doc.requiredTokens || doc.requiredItems || [];
      for (const term of checks) {
        assert.ok(
          content.includes(term),
          `Expected ${doc.file} to include substantive term "${term}"`
        );
      }
    });
  }
});

describe('Suite 2: Shared Contract Fixtures Compatibility for Frontend', () => {
  test('incident-bad-deployment fixture complies with frontend display requirements', () => {
    const fixturePath = resolve(ROOT_DIR, 'packages/contracts/fixtures/incident-bad-deployment.fixture.json');
    assert.ok(existsSync(fixturePath), 'Fixture file must exist');
    const fixture = JSON.parse(readFileSync(fixturePath, 'utf8'));

    // Invariant checks required by frontend display components
    assert.match(fixture.incidentNumber, /^INC-\d{4}$/, 'Incident number must match INC-xxxx');
    assert.match(
      fixture.id,
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      'Incident ID must be valid UUID v4'
    );
    assert.match(fixture.detectedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/, 'Timestamp must be UTC ISO-8601');
    assert.match(fixture.updatedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/, 'Timestamp must be UTC ISO-8601');
    assert.strictEqual(typeof fixture.version, 'number', 'Version property must be integer for optimistic locking');
    assert.strictEqual(fixture.isFixture, true, 'isFixture must be true for demo safety indicator');
    assert.ok(['critical', 'high', 'medium', 'low'].includes(fixture.severity), 'Severity must be valid enum');
    assert.strictEqual(fixture.environment, 'production', 'Environment must be lowercase production');
    assert.ok(Array.isArray(fixture.affectedComponents), 'Affected components must be an array');
    assert.ok(Array.isArray(fixture.evidenceIds), 'Evidence IDs must be an array');
  });

  test('scenario-list fixture provides valid demo trigger presets for frontend modal', () => {
    const fixturePath = resolve(ROOT_DIR, 'packages/contracts/fixtures/scenario-list.fixture.json');
    assert.ok(existsSync(fixturePath), 'Scenario list fixture must exist');
    const scenarios = JSON.parse(readFileSync(fixturePath, 'utf8'));

    assert.ok(Array.isArray(scenarios), 'Scenarios must be an array');
    assert.ok(scenarios.length >= 3, 'Must contain at least 3 demo scenarios');

    for (const sc of scenarios) {
      assert.ok(sc.id, 'Scenario must have an ID');
      assert.ok(sc.title, 'Scenario must have a title');
      assert.ok(sc.description, 'Scenario must have a description');
      assert.ok(sc.targetService, 'Scenario must specify targetService');
      assert.ok(['critical', 'high', 'medium', 'low'].includes(sc.severity), 'Scenario severity must be valid');
      assert.strictEqual(sc.isSimulatedOnly, true, 'Scenario must be simulated only');
    }
  });
});

describe('Suite 3: Zero-Secrets Scan in Product Specifications', () => {
  const secretPatterns = [
    /(?:ghp|gho|ghu|ghs|ghr)_[a-zA-Z0-9_]{36}/, // GitHub PAT
    /AKIA[0-9A-Z]{16}/, // AWS Access Key
    /AIza[0-9A-Za-z-_]{35}/, // Google API Key
    /sk_live_[0-9a-zA-Z]{24}/, // Stripe Secret Key
    /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/, // Private Key
    /postgres:\/\/[a-zA-Z0-9_-]+:[a-zA-Z0-9_-]+@/, // Postgres with password
  ];

  const productFiles = [
    'docs/product/product-journey.md',
    'docs/product/demo-storyboard.md',
    'docs/product/evidence-inventory.md',
    'docs/product/acceptance-checklist.md',
  ];

  for (const file of productFiles) {
    test(`Zero secrets present in ${file}`, () => {
      const fullPath = resolve(ROOT_DIR, file);
      const content = readFileSync(fullPath, 'utf8');

      for (const pattern of secretPatterns) {
        assert.doesNotMatch(
          content,
          pattern,
          `File ${file} contains a pattern matching forbidden secret signature: ${pattern}`
        );
      }
    });
  }
});

describe('Suite 4: Accessibility, Operations UI Invariants & Runtime Distinctions', () => {
  test('demo storyboard enforces WCAG 2.1 AA token ratios, typography and all 10 screens', () => {
    const storyboard = readFileSync(resolve(ROOT_DIR, 'docs/product/demo-storyboard.md'), 'utf8');
    assert.ok(storyboard.includes('4.5:1'), 'Must specify 4.5:1 contrast requirement');
    assert.ok(storyboard.includes('JetBrains Mono'), 'Must specify JetBrains Mono for telemetry/logs');
    assert.ok(storyboard.includes('Inter'), 'Must specify Inter for UI typography');
    assert.ok(storyboard.includes('aria-live'), 'Must specify aria-live for streaming updates');
    assert.ok(storyboard.includes('Screen 10: Global UX'), 'Must include Screen 10 wireflow');
  });

  test('acceptance checklist specifies desktop viewport bounds and cold-start resilience', () => {
    const checklist = readFileSync(resolve(ROOT_DIR, 'docs/product/acceptance-checklist.md'), 'utf8');
    assert.ok(checklist.includes('1440px'), 'Must specify 1440px target desktop viewport');
    assert.ok(checklist.includes('1280px'), 'Must specify 1280px minimum desktop viewport');
    assert.ok(checklist.includes('Render Free-Tier Cold-Start'), 'Must address Render cold start (~45-60s)');
  });

  test('runtime integrations and live accessibility audits are truthfully marked as pending runtime', () => {
    const checklist = readFileSync(resolve(ROOT_DIR, 'docs/product/acceptance-checklist.md'), 'utf8');
    assert.ok(
      checklist.includes('WCAG 2.1 AA Live Browser Audit') && checklist.includes('PENDING RUNTIME'),
      'Live accessibility audit must be marked as PENDING RUNTIME'
    );
    assert.ok(
      checklist.includes('Live Next.js Contract Fetch Integration') && checklist.includes('PENDING RUNTIME'),
      'Live Next.js runtime integration must be marked as PENDING RUNTIME'
    );
  });
});
