/**
 * Automated Verification Suite: Frontend Services Catalog & Incident Lifecycle UI
 * Traceability: Spec §6, §8, §10, Appendix B.1, Appendix Q.3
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

describe('Suite 1: Operations Console StatusBadge & TierBadge Tokens', async () => {
  const badgeFile = path.join(REPO_ROOT, 'apps', 'web', 'components', 'ui', 'Badge.tsx');

  it('Badge.tsx must exist and export SeverityBadge, StatusBadge, and TierBadge', () => {
    assert.ok(fs.existsSync(badgeFile), 'Badge.tsx must exist');
    const content = fs.readFileSync(badgeFile, 'utf-8');
    assert.ok(content.includes('export function SeverityBadge'), 'Must export SeverityBadge');
    assert.ok(content.includes('export function StatusBadge'), 'Must export StatusBadge');
    assert.ok(content.includes('export function TierBadge'), 'Must export TierBadge');
  });

  it('StatusBadge must define styling tokens for all 6 lifecycle states', () => {
    const content = fs.readFileSync(badgeFile, 'utf-8');
    const expectedStatuses = ['open', 'acknowledged', 'investigating', 'identified', 'mitigating', 'resolved'];
    for (const status of expectedStatuses) {
      assert.ok(
        content.includes(`${status}:`),
        `StatusBadge styles must define token mapping for state '${status}'`
      );
    }
  });

  it('TierBadge must define styling tokens for all 3 service tiers', () => {
    const content = fs.readFileSync(badgeFile, 'utf-8');
    const expectedTiers = ['tier-1', 'tier-2', 'tier-3'];
    for (const tier of expectedTiers) {
      assert.ok(
        content.includes(`'${tier}':`),
        `TierBadge styles must define token mapping for tier '${tier}'`
      );
    }
  });
});

describe('Suite 2: Strongly Typed ApiClient Lifecycle & Services Extensions', async () => {
  const { ApiClient, ProblemDetailsClientError } = await import('../apps/web/lib/api-client.ts');

  it('ApiClient must define services catalog and lifecycle transition methods', () => {
    const client = new ApiClient();
    assert.strictEqual(typeof client.getServices, 'function');
    assert.strictEqual(typeof client.getServiceById, 'function');
    assert.strictEqual(typeof client.transitionIncident, 'function');
    assert.strictEqual(typeof client.assignIncident, 'function');
    assert.strictEqual(typeof client.addIncidentComment, 'function');
    assert.strictEqual(typeof client.getIncidentEvents, 'function');
    assert.strictEqual(typeof client.getIncidentReopens, 'function');
  });

  it('ApiClient.getServices formats query parameters correctly', async () => {
    let capturedUrl = '';
    const mockFetch = async (url) => {
      capturedUrl = String(url);
      return {
        ok: true,
        json: async () => [],
      };
    };

    const client = new ApiClient({ baseUrl: 'http://test-api:3001', fetchFn: mockFetch });
    await client.getServices(true, 'tier-1');
    assert.ok(
      capturedUrl.includes('/api/v1/services?includeArchived=true&tier=tier-1'),
      `URL should contain query parameters. Actual: ${capturedUrl}`
    );
  });

  it('ApiClient.transitionIncident dispatches POST request with version payload', async () => {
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
          id: 'inc-123',
          status: 'resolved',
          version: 2,
        }),
      };
    };

    const client = new ApiClient({ baseUrl: 'http://test-api:3001', fetchFn: mockFetch });
    const result = await client.transitionIncident('inc-123', {
      toStatus: 'resolved',
      version: 1,
      resolutionSummary: 'Deployed memory-policy configuration patch',
    });

    assert.strictEqual(capturedUrl, 'http://test-api:3001/api/v1/incidents/inc-123/transition');
    assert.strictEqual(capturedMethod, 'POST');
    const parsedBody = JSON.parse(capturedBody);
    assert.strictEqual(parsedBody.toStatus, 'resolved');
    assert.strictEqual(parsedBody.version, 1);
    assert.strictEqual(parsedBody.resolutionSummary, 'Deployed memory-policy configuration patch');
    assert.strictEqual(result.status, 'resolved');
  });

  it('ProblemDetailsClientError identifies 409 Conflict and 403 Forbidden', () => {
    const conflictErr = new ProblemDetailsClientError({
      status: 409,
      type: 'https://sentinelops.dev/errors/conflict',
      title: 'Conflict',
      detail: 'Optimistic concurrency violation',
    });
    assert.strictEqual(conflictErr.isConflict, true);
    assert.strictEqual(conflictErr.isForbidden, false);

    const forbiddenErr = new ProblemDetailsClientError({
      status: 403,
      type: 'https://sentinelops.dev/errors/forbidden',
      title: 'Forbidden',
      detail: 'Viewer role cannot approve mutations',
    });
    assert.strictEqual(forbiddenErr.isConflict, false);
    assert.strictEqual(forbiddenErr.isForbidden, true);
  });
});

describe('Suite 3: Spec Appendix B.1 Legal Transition Matrix Invariants', async () => {
  const { LEGAL_INCIDENT_TRANSITIONS } = await import('../apps/web/lib/contracts.ts');

  it('LEGAL_INCIDENT_TRANSITIONS covers all 6 states in the state machine', () => {
    const states = ['open', 'acknowledged', 'investigating', 'identified', 'mitigating', 'resolved'];
    for (const state of states) {
      assert.ok(
        Array.isArray(LEGAL_INCIDENT_TRANSITIONS[state]),
        `State '${state}' must have defined transitions array`
      );
    }
  });

  it('open state allows transition to acknowledged, investigating, and resolved', () => {
    assert.deepStrictEqual(
      [...LEGAL_INCIDENT_TRANSITIONS.open],
      ['acknowledged', 'investigating', 'resolved']
    );
  });

  it('resolved state strictly allows reopening back to open only', () => {
    assert.deepStrictEqual(
      [...LEGAL_INCIDENT_TRANSITIONS.resolved],
      ['open']
    );
  });
});

describe('Suite 4: Monitored Services & Incident UI Component Structure', () => {
  const servicesPagePath = path.join(REPO_ROOT, 'apps', 'web', 'app', 'services', 'page.tsx');
  const incidentsPagePath = path.join(REPO_ROOT, 'apps', 'web', 'app', 'incidents', 'page.tsx');
  const incidentDetailPath = path.join(REPO_ROOT, 'apps', 'web', 'app', 'incidents', '[id]', 'page.tsx');
  const navbarPath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'navigation', 'Navbar.tsx');

  it('services/page.tsx defines service registry cards, tier filtering, and empty/loading states', () => {
    assert.ok(fs.existsSync(servicesPagePath), 'services/page.tsx must exist');
    const content = fs.readFileSync(servicesPagePath, 'utf-8');
    assert.ok(content.includes('Monitored Services Registry'), 'Must render page header');
    assert.ok(content.includes('tierFilter'), 'Must manage tier filter state');
    assert.ok(content.includes('searchQuery'), 'Must support keyword search');
    assert.ok(content.includes('FALLBACK_SERVICES'), 'Must include resilient fallback fixtures');
    assert.ok(content.includes('TierBadge'), 'Must use TierBadge component');
  });

  it('Navbar.tsx includes Services navigation link', () => {
    const content = fs.readFileSync(navbarPath, 'utf-8');
    assert.ok(content.includes('href="/services"'), 'Navbar must link to /services');
    assert.ok(content.includes('Services'), 'Navbar link label must be Services');
  });

  it('incidents/page.tsx supports open and acknowledged statuses in filter dropdown', () => {
    const content = fs.readFileSync(incidentsPagePath, 'utf-8');
    assert.ok(content.includes('value="open"'), 'Must have open status option');
    assert.ok(content.includes('value="acknowledged"'), 'Must have acknowledged status option');
    assert.ok(content.includes('Assignee'), 'Must have Assignee table column');
  });

  it('incidents/[id]/page.tsx implements lifecycle transitions, resolution modal, and timeline journal', () => {
    const content = fs.readFileSync(incidentDetailPath, 'utf-8');
    assert.ok(content.includes('LEGAL_INCIDENT_TRANSITIONS'), 'Must import LEGAL_INCIDENT_TRANSITIONS');
    assert.ok(content.includes('resolutionSummaryInput'), 'Must manage resolutionSummary input state');
    assert.ok(content.includes('reopenReasonInput'), 'Must manage reopenReason input state');
    assert.ok(content.includes('Timeline & Activity Journal'), 'Must render timeline journal header');
    assert.ok(content.includes('handleAddComment'), 'Must support posting timeline comments');
    assert.ok(content.includes('handleAssign'), 'Must support assigning incident');
  });
});

describe('Suite 5: Zero Secrets Scan Across Frontend Codebase', () => {
  it('no sensitive credentials, private keys, or secret tokens in frontend files', () => {
    const filesToScan = [
      path.join(REPO_ROOT, 'apps', 'web', 'components', 'ui', 'Badge.tsx'),
      path.join(REPO_ROOT, 'apps', 'web', 'components', 'navigation', 'Navbar.tsx'),
      path.join(REPO_ROOT, 'apps', 'web', 'lib', 'api-client.ts'),
      path.join(REPO_ROOT, 'apps', 'web', 'app', 'services', 'page.tsx'),
      path.join(REPO_ROOT, 'apps', 'web', 'app', 'incidents', 'page.tsx'),
      path.join(REPO_ROOT, 'apps', 'web', 'app', 'incidents', '[id]', 'page.tsx'),
    ];

    const secretPatterns = [
      /AKIA[0-9A-Z]{16}/,
      /ghp_[0-9a-zA-Z]{36}/,
      /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/,
      /(?:password|passwd|pwd)\s*=\s*['"][^'"]+['"]/i,
      /(?:api[_-]?key|secret[_-]?key)\s*=\s*['"][^'"]+['"]/i,
    ];

    for (const filePath of filesToScan) {
      if (fs.existsSync(filePath)) {
        const text = fs.readFileSync(filePath, 'utf-8');
        for (const pattern of secretPatterns) {
          assert.strictEqual(
            pattern.test(text),
            false,
            `Secret pattern ${pattern} matched in ${filePath}`
          );
        }
      }
    }
  });
});

