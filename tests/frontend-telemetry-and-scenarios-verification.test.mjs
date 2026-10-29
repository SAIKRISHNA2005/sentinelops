/**
 * Automated Verification Suite: Frontend Telemetry Ingestion, Scenarios & Timeline Visualization
 * Traceability: Spec §6, §14.2, §15, Appendix B.1, Appendix Q.3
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

describe('Suite 1: Canonical Scenario Contracts & Definitions (Spec §14.2)', async () => {
  const scenariosFile = path.join(REPO_ROOT, 'packages', 'contracts', 'src', 'scenarios.ts');

  it('scenarios.ts must exist and export CANONICAL_DEMO_SCENARIOS', () => {
    assert.ok(fs.existsSync(scenariosFile), 'packages/contracts/src/scenarios.ts must exist');
    const content = fs.readFileSync(scenariosFile, 'utf-8');
    assert.ok(content.includes('export const CANONICAL_DEMO_SCENARIOS'), 'Must export CANONICAL_DEMO_SCENARIOS');
  });

  it('CANONICAL_DEMO_SCENARIOS contains exactly the 5 canonical failure modes from Spec §14.2', async () => {
    const { CANONICAL_DEMO_SCENARIOS } = await import('../packages/contracts/src/scenarios.ts');
    assert.strictEqual(Array.isArray(CANONICAL_DEMO_SCENARIOS), true, 'Must be an array');
    assert.strictEqual(CANONICAL_DEMO_SCENARIOS.length, 5, 'Must have exactly 5 canonical scenarios');

    const expectedIds = [
      'bad-canary-deployment',
      'connection-pool-saturation',
      'database-deadlock',
      'dependency-latency-spike',
      'auth-cert-expiry',
    ];

    const actualIds = CANONICAL_DEMO_SCENARIOS.map((s) => s.id);
    for (const id of expectedIds) {
      assert.ok(actualIds.includes(id), `Missing canonical scenario: ${id}`);
    }

    for (const s of CANONICAL_DEMO_SCENARIOS) {
      assert.ok(s.title, `Scenario ${s.id} must have a title`);
      assert.ok(s.targetService, `Scenario ${s.id} must have a targetService`);
      assert.ok(s.description, `Scenario ${s.id} must have a description`);
      assert.ok(s.estimatedDurationSeconds > 0, `Scenario ${s.id} must have a positive estimatedDurationSeconds`);
      assert.ok(s.isSimulatedOnly === true, `Scenario ${s.id} must be flagged isSimulatedOnly: true`);
      assert.ok(Array.isArray(s.tags) && s.tags.length > 0, `Scenario ${s.id} must have descriptive tags`);
    }
  });
});

describe('Suite 2: Strongly Typed ApiClient Telemetry & Scenario Client Methods', async () => {
  const { ApiClient } = await import('../apps/web/lib/api-client.ts');

  it('ApiClient must define telemetry and scenario trigger methods', () => {
    const client = new ApiClient();
    assert.strictEqual(typeof client.getScenarios, 'function');
    assert.strictEqual(typeof client.triggerScenario, 'function');
    assert.strictEqual(typeof client.resetDemoEnvironment, 'function');
    assert.strictEqual(typeof client.ingestAlert, 'function');
    assert.strictEqual(typeof client.ingestDeployment, 'function');
  });

  it('ApiClient.triggerScenario dispatches POST request with scenarioId and seed', async () => {
    let capturedUrl = '';
    let capturedMethod = '';
    let capturedBody = '';

    const mockFetch = async (url, options) => {
      capturedUrl = String(url);
      capturedMethod = options.method;
      capturedBody = options.body;
      return {
        ok: true,
        json: async () => ({
          success: true,
          scenarioId: 'bad-canary-deployment',
          incidentId: '550e8400-e29b-41d4-a716-446655440001',
          incidentNumber: 'INC-0001',
          status: 'started',
          executionProfile: 'hosted_fixture',
          message: 'Scenario triggered',
          triggeredAt: new Date().toISOString(),
        }),
      };
    };

    const client = new ApiClient({ baseUrl: 'http://test-api:3001', fetchFn: mockFetch });
    const res = await client.triggerScenario('bad-canary-deployment', 42, 'responder');

    assert.ok(capturedUrl.includes('/api/v1/demo/scenarios/bad-canary-deployment/run'));
    assert.strictEqual(capturedMethod, 'POST');
    assert.deepStrictEqual(JSON.parse(capturedBody), { seed: 42 });
    assert.strictEqual(res.incidentNumber, 'INC-0001');
    assert.strictEqual(res.scenarioId, 'bad-canary-deployment');
  });

  it('ApiClient.resetDemoEnvironment dispatches POST request with confirmation string', async () => {
    let capturedUrl = '';
    let capturedMethod = '';
    let capturedBody = '';

    const mockFetch = async (url, options) => {
      capturedUrl = String(url);
      capturedMethod = options.method;
      capturedBody = options.body;
      return {
        ok: true,
        json: async () => ({
          success: true,
          message: 'Demo environment reset. Ephemeral telemetry rows purged.',
          rowsPurged: 12,
        }),
      };
    };

    const client = new ApiClient({ baseUrl: 'http://test-api:3001', fetchFn: mockFetch });
    const res = await client.resetDemoEnvironment('admin');

    assert.ok(capturedUrl.includes('/api/v1/demo/reset'));
    assert.strictEqual(capturedMethod, 'POST');
    assert.deepStrictEqual(JSON.parse(capturedBody), { confirmation: 'RESET_DEMO' });
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.rowsPurged, 12);
  });

  it('ApiClient.ingestAlert and ingestDeployment format telemetry ingestion payloads with headers', async () => {
    let alertUrl = '';
    let alertHeaders = {};
    let deployUrl = '';
    let deployHeaders = {};

    const mockFetch = async (url, options) => {
      const u = String(url);
      if (u.includes('/alerts')) {
        alertUrl = u;
        alertHeaders = options.headers;
        return { ok: true, json: async () => ({ accepted: 1, action: 'created', alertId: 'alt-1', incidentId: 'inc-1' }) };
      }
      deployUrl = u;
      deployHeaders = options.headers;
      return { ok: true, json: async () => ({ id: 'dep-1', serviceId: 'checkout-service', status: 'completed' }) };
    };

    const client = new ApiClient({ baseUrl: 'http://test-api:3001', fetchFn: mockFetch });
    await client.ingestAlert({
      serviceName: 'checkout-service',
      ruleName: 'P99Latency',
      severity: 'critical',
    });
    const getHeader = (headers, name) => {
      if (!headers) return undefined;
      if (typeof headers.get === 'function') return headers.get(name);
      return headers[name] || headers[name.toLowerCase()];
    };

    assert.ok(alertUrl.includes('/api/v1/telemetry/alerts'));
    assert.strictEqual(getHeader(alertHeaders, 'x-ingestion-token'), 'sentinelops_ingest_token_default');

    await client.ingestDeployment({
      serviceName: 'checkout-service',
      version: 'v2.4.1',
      commitSha: 'c7a18f2',
    });
    assert.ok(deployUrl.includes('/api/v1/telemetry/deployments'));
    assert.strictEqual(getHeader(deployHeaders, 'x-ingestion-token'), 'sentinelops_ingest_token_default');
  });
});

describe('Suite 3: ScenarioTriggerModal Role Gating & Truthful Fixture Notice', () => {
  const modalFile = path.join(REPO_ROOT, 'apps', 'web', 'components', 'scenarios', 'ScenarioTriggerModal.tsx');

  it('ScenarioTriggerModal.tsx must exist', () => {
    assert.ok(fs.existsSync(modalFile), 'ScenarioTriggerModal.tsx must exist');
  });

  it('ScenarioTriggerModal enforces Viewer read-only restrictions and displays truthful synthetic badges', () => {
    const content = fs.readFileSync(modalFile, 'utf-8');

    // Role check
    assert.ok(content.includes('isViewer'), 'Must inspect isViewer role status');
    assert.ok(content.includes('disabled={isViewer'), 'Trigger buttons must be disabled for Viewer');
    assert.ok(content.includes('Viewer role is read-only'), 'Must communicate read-only limitation to viewer');

    // Honest fixture label
    assert.ok(content.includes('[SYNTHETIC SCENARIO]'), 'Must render truthful [SYNTHETIC SCENARIO] badge');
    assert.ok(content.includes('CANONICAL_DEMO_SCENARIOS'), 'Must render canonical scenarios');
  });
});

describe('Suite 4: DemoResetModal Admin Confirmation & Safety Guards', () => {
  const resetModalFile = path.join(REPO_ROOT, 'apps', 'web', 'components', 'scenarios', 'DemoResetModal.tsx');

  it('DemoResetModal.tsx must exist', () => {
    assert.ok(fs.existsSync(resetModalFile), 'DemoResetModal.tsx must exist');
  });

  it('DemoResetModal requires exact "RESET DEMO" confirmation string and gates to Admin', () => {
    const content = fs.readFileSync(resetModalFile, 'utf-8');

    assert.ok(content.includes('RESET DEMO'), 'Must require exact typed confirmation "RESET DEMO"');
    assert.ok(content.includes('isAdmin'), 'Must gate to isAdmin');
    assert.ok(content.includes('isConfirmed'), 'Must inspect isConfirmed state');
    assert.ok(content.includes('disabled={!isAdmin || !isConfirmed'), 'Must block submission when confirmation does not match');
    assert.ok(content.includes('[SYNTHETIC ENVIRONMENT]'), 'Must explicitly indicate synthetic environment state');
  });
});

describe('Suite 5: Incident Timeline Telemetry & Deployment Card Representation', () => {
  const detailPageFile = path.join(REPO_ROOT, 'apps', 'web', 'app', 'incidents', '[id]', 'page.tsx');

  it('Incident detail page defines TimelineEventCard supporting alert and deployment signals', () => {
    const content = fs.readFileSync(detailPageFile, 'utf-8');

    assert.ok(content.includes('function TimelineEventCard'), 'Must define TimelineEventCard');
    assert.ok(content.includes('isAlert'), 'Must detect alert events');
    assert.ok(content.includes('isDeployment'), 'Must detect deployment events');
    assert.ok(content.includes('ALERT'), 'Must render ALERT badge label');
    assert.ok(content.includes('DEPLOY'), 'Must render DEPLOY badge label');
    assert.ok(content.includes('[SYNTHETIC SIGNAL]'), 'Must render truthful [SYNTHETIC SIGNAL] badge');
    assert.ok(content.includes('commit:'), 'Must render git commit chip for deployment events');
  });

  it('Incident detail page includes sample fallback alert and deployment events for Profile H waking instances', () => {
    const content = fs.readFileSync(detailPageFile, 'utf-8');
    assert.ok(content.includes('RedisMemoryExhaustion'), 'Must include alert in fallback events');
    assert.ok(content.includes('Version v2.4.1'), 'Must include deployment in fallback events');
  });
});

describe('Suite 6: Zero Secrets & Clean Repository Hygiene', () => {
  const filesToCheck = [
    path.join(REPO_ROOT, 'packages', 'contracts', 'src', 'scenarios.ts'),
    path.join(REPO_ROOT, 'apps', 'web', 'components', 'scenarios', 'ScenarioTriggerModal.tsx'),
    path.join(REPO_ROOT, 'apps', 'web', 'components', 'scenarios', 'DemoResetModal.tsx'),
    path.join(REPO_ROOT, 'apps', 'web', 'app', 'incidents', '[id]', 'page.tsx'),
    path.join(REPO_ROOT, 'apps', 'web', 'app', 'incidents', 'page.tsx'),
  ];

  const forbiddenPatterns = [
    /AKIA[0-9A-Z]{16}/,
    /-----BEGIN (RSA |EC )?PRIVATE KEY-----/,
    /ghp_[0-9a-zA-Z]{36}/,
    /gho_[0-9a-zA-Z]{36}/,
    /xox[baprs]-[0-9a-zA-Z]{10,48}/,
    /sk-[0-9a-zA-Z]{20,48}/,
    /bearer\s+[a-zA-Z0-9_\-\.]{20,}/i,
    /postgres:\/\/.*:.*@/i,
  ];

  it('Frontend files must contain zero committed credentials or private keys', () => {
    for (const file of filesToCheck) {
      if (fs.existsSync(file)) {
        const text = fs.readFileSync(file, 'utf-8');
        for (const pattern of forbiddenPatterns) {
          assert.strictEqual(
            pattern.test(text),
            false,
            `File ${path.basename(file)} contains pattern matching forbidden secret: ${pattern}`
          );
        }
      }
    }
  });
});
