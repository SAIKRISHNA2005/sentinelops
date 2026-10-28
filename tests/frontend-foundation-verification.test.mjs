import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve('.');

// Luminance and Contrast calculation helper functions (WCAG 2.1 algorithm)
function getLuminance(hexColor) {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;

  const toLinear = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function getContrastRatio(hex1, hex2) {
  const lum1 = getLuminance(hex1);
  const lum2 = getLuminance(hex2);
  const brighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (brighter + 0.05) / (darker + 0.05);
}

describe('Suite 1: Next.js App Router Structure & File Skeletons', () => {
  const requiredFiles = [
    'apps/web/package.json',
    'apps/web/tsconfig.json',
    'apps/web/app/globals.css',
    'apps/web/app/layout.tsx',
    'apps/web/app/page.tsx',
    'apps/web/app/incidents/page.tsx',
    'apps/web/app/incidents/[id]/page.tsx',
    'apps/web/lib/contracts.ts',
    'apps/web/lib/api-client.ts',
    'apps/web/components/ui/Badge.tsx',
    'apps/web/components/ui/FixturePill.tsx',
    'apps/web/components/system/ColdStartRadar.tsx',
    'apps/web/components/remediation/ActionGateButton.tsx',
  ];

  it('all required frontend application skeleton files must exist', () => {
    for (const relPath of requiredFiles) {
      const fullPath = path.join(REPO_ROOT, relPath);
      assert.ok(fs.existsSync(fullPath), `Required frontend file must exist: ${relPath}`);
    }
  });

  it('apps/web/package.json must configure Next.js 15, React 19, and Tailwind CSS', () => {
    const pkgJson = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'apps/web/package.json'), 'utf-8'));
    assert.strictEqual(pkgJson.name, '@sentinelops/web');
    assert.ok(pkgJson.dependencies.next.includes('15'), 'Must depend on Next.js 15+');
    assert.ok(pkgJson.dependencies.react.includes('19'), 'Must depend on React 19+');
    assert.ok(pkgJson.devDependencies.tailwindcss, 'Must configure Tailwind CSS');
  });

  it('apps/web/app/layout.tsx must declare ARIA landmarks and WCAG skip link', () => {
    const content = fs.readFileSync(path.join(REPO_ROOT, 'apps/web/app/layout.tsx'), 'utf-8');
    assert.ok(content.includes('role="banner"'), 'Layout must define banner landmark');
    assert.ok(content.includes('role="main"'), 'Layout must define main landmark');
    assert.ok(content.includes('role="contentinfo"'), 'Layout must define contentinfo landmark');
    assert.ok(content.includes('Skip to main content'), 'Layout must include skip-to-content link for WCAG AA');
  });
});

describe('Suite 2: Typed API Client & Contract Interception', () => {
  it('ApiClient must route requests with x-user-role and process JSON responses', async () => {
    const { ApiClient } = await import('../apps/web/lib/api-client.ts');

    let capturedUrl = '';
    let capturedHeaders = null;

    const mockFetch = async (url, options) => {
      capturedUrl = url;
      capturedHeaders = options.headers;
      return {
        ok: true,
        json: async () => [
          {
            id: '550e8400-e29b-41d4-a716-446655440001',
            incidentNumber: 'INC-0001',
            title: 'Redis Cache Exhaustion',
            severity: 'critical',
            status: 'investigating',
            environment: 'production',
            isFixture: true,
            version: 1,
            createdAt: '2026-10-28T14:00:00Z',
            updatedAt: '2026-10-28T14:05:00Z',
          },
        ],
      };
    };

    const client = new ApiClient({
      baseUrl: 'http://localhost:3001',
      fetchFn: mockFetch,
      defaultRole: 'viewer',
    });

    const incidents = await client.getIncidents();
    assert.strictEqual(capturedUrl, 'http://localhost:3001/api/v1/incidents');
    assert.strictEqual(capturedHeaders.get('x-user-role'), 'viewer');
    assert.strictEqual(incidents.length, 1);
    assert.strictEqual(incidents[0].incidentNumber, 'INC-0001');
  });

  it('ApiClient.checkPing must target /health/ping endpoint', async () => {
    const { ApiClient } = await import('../apps/web/lib/api-client.ts');

    let pingUrl = '';
    const mockFetch = async (url) => {
      pingUrl = url;
      return {
        ok: true,
        json: async () => ({ status: 'pong', profile: 'hosted_fixture', timestamp: '2026-10-28T14:00:00Z' }),
      };
    };

    const client = new ApiClient({ baseUrl: 'http://localhost:3001', fetchFn: mockFetch });
    const pong = await client.checkPing();
    assert.strictEqual(pingUrl, 'http://localhost:3001/health/ping');
    assert.strictEqual(pong.status, 'pong');
  });
});

describe('Suite 3: RFC 7807 Error Parsing & Optimistic Concurrency 409 Interception', () => {
  it('ProblemDetailsClientError must catch HTTP 409 Conflict with isConflict === true', async () => {
    const { ApiClient, ProblemDetailsClientError } = await import('../apps/web/lib/api-client.ts');

    const mockConflictFetch = async () => {
      return {
        ok: false,
        status: 409,
        statusText: 'Conflict',
        json: async () => ({
          type: 'https://sentinelops.dev/errors/concurrency-conflict',
          title: 'Optimistic Locking Conflict',
          status: 409,
          detail: 'Incident version mismatch: database version 2 differs from submitted version 1.',
          instance: '/api/v1/incidents/550e8400-e29b-41d4-a716-446655440001',
        }),
      };
    };

    const client = new ApiClient({ baseUrl: 'http://localhost:3001', fetchFn: mockConflictFetch });

    try {
      await client.updateIncident('550e8400-e29b-41d4-a716-446655440001', {
        version: 1,
        status: 'mitigated',
      });
      assert.fail('Expected updateIncident to throw ProblemDetailsClientError');
    } catch (err) {
      assert.ok(err instanceof ProblemDetailsClientError, 'Must be instance of ProblemDetailsClientError');
      assert.strictEqual(err.status, 409);
      assert.strictEqual(err.isConflict, true);
      assert.strictEqual(err.isForbidden, false);
      assert.ok(err.detail.includes('Incident version mismatch'));
    }
  });

  it('ProblemDetailsClientError must catch HTTP 403 Forbidden with isForbidden === true', async () => {
    const { ApiClient, ProblemDetailsClientError } = await import('../apps/web/lib/api-client.ts');

    const mockForbiddenFetch = async () => {
      return {
        ok: false,
        status: 403,
        statusText: 'Forbidden',
        json: async () => ({
          type: 'https://sentinelops.dev/errors/forbidden',
          title: 'Forbidden Access',
          status: 403,
          detail: 'Role viewer does not have permission to execute remediation jobs.',
          instance: '/api/v1/jobs',
        }),
      };
    };

    const client = new ApiClient({ baseUrl: 'http://localhost:3001', fetchFn: mockForbiddenFetch });

    try {
      await client.createIncident({
        title: 'Unauthorized Test',
        severity: 'critical',
        environment: 'production',
        serviceName: 'checkout-api',
      }, 'viewer');
      assert.fail('Expected createIncident to throw 403 error');
    } catch (err) {
      assert.ok(err instanceof ProblemDetailsClientError);
      assert.strictEqual(err.status, 403);
      assert.strictEqual(err.isForbidden, true);
      assert.strictEqual(err.isConflict, false);
    }
  });
});

describe('Suite 4: Design Tokens, WCAG 2.1 AA Contrast Ratios & Truthful Fixture Badge', () => {
  const cssPath = path.join(REPO_ROOT, 'apps/web/app/globals.css');
  const cssContent = fs.readFileSync(cssPath, 'utf-8');

  it('globals.css must define dark console color palette', () => {
    assert.ok(cssContent.includes('--surface-base: #090d16'), 'Must set base surface to dark console #090d16');
    assert.ok(cssContent.includes('--text-primary: #f0f4fc'), 'Must set primary text to #f0f4fc');
    assert.ok(cssContent.includes('--text-secondary: #94a3b8'), 'Must set secondary text to #94a3b8');
    assert.ok(cssContent.includes('--text-muted: #718096'), 'Must set muted text to accessible #718096');
  });

  it('text tokens against surface base must satisfy WCAG 2.1 AA (> 4.5:1 ratio)', () => {
    const bg = '#090d16';
    const primaryContrast = getContrastRatio('#f0f4fc', bg);
    const secondaryContrast = getContrastRatio('#94a3b8', bg);
    const mutedContrast = getContrastRatio('#718096', bg);

    assert.ok(primaryContrast >= 4.5, `Primary text contrast (${primaryContrast.toFixed(2)}) must be >= 4.5:1`);
    assert.ok(secondaryContrast >= 4.5, `Secondary text contrast (${secondaryContrast.toFixed(2)}) must be >= 4.5:1`);
    assert.ok(mutedContrast >= 4.5, `Muted text contrast (${mutedContrast.toFixed(2)}) must be >= 4.5:1`);
  });

  it('FixturePill component must truthfully render [SYNTHETIC SCENARIO]', () => {
    const pillPath = path.join(REPO_ROOT, 'apps/web/components/ui/FixturePill.tsx');
    const pillContent = fs.readFileSync(pillPath, 'utf-8');
    assert.ok(pillContent.includes('[SYNTHETIC SCENARIO]'), 'FixturePill must contain literal [SYNTHETIC SCENARIO]');
    assert.ok(pillContent.includes('!isFixture'), 'Must check !isFixture');
    assert.ok(pillContent.includes('return null;'), 'Must return null when isFixture is falsy');
  });
});

describe('Suite 5: Cold-Start Radar Polling & Role Gating Logic', () => {
  it('ColdStartRadar component must monitor Render free-tier wake-up with 50s threshold', () => {
    const radarPath = path.join(REPO_ROOT, 'apps/web/components/system/ColdStartRadar.tsx');
    const content = fs.readFileSync(radarPath, 'utf-8');
    assert.ok(content.includes('50000') || content.includes('50_000'), 'Must track 50-second wake-up threshold');
    assert.ok(content.includes('idle') && content.includes('waking') && content.includes('connected') && content.includes('timeout'), 'Must support all radar states');
  });

  it('ActionGateButton component must disable mutation actions for Viewer role', () => {
    const btnPath = path.join(REPO_ROOT, 'apps/web/components/remediation/ActionGateButton.tsx');
    const content = fs.readFileSync(btnPath, 'utf-8');
    assert.ok(content.includes("role === 'viewer'"), 'Must verify viewer role for gating');
    assert.ok(content.includes('disabled={isViewer'), 'Must disable button when viewer');
    assert.ok(content.includes('Public Viewer access is read-only by contract'), 'Must render informative contract disclaimer tooltip');
  });
});

describe('Suite 6: Zero Secrets Scan Across Frontend Codebase', () => {
  const frontendDir = path.join(REPO_ROOT, 'apps/web');

  function scanDirectory(dir) {
    const files = [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'node_modules' && entry.name !== '.next') {
          files.push(...scanDirectory(fullPath));
        }
      } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx') || entry.name.endsWith('.json') || entry.name.endsWith('.css'))) {
        files.push(fullPath);
      }
    }
    return files;
  }

  it('no sensitive secret keys, credentials, or private keys in frontend source files', () => {
    const allFiles = scanDirectory(frontendDir);
    const forbiddenPatterns = [
      /ghp_[a-zA-Z0-9]{36}/,
      /github_pat_[a-zA-Z0-9_]{82}/,
      /-----BEGIN (RSA |EC )?PRIVATE KEY-----/,
      /postgres:\/\/[^:]+:[^@]+@/,
      /redis:\/\/[^:]+:[^@]+@/,
      /NEXT_PUBLIC_SECRET/,
      /NEXT_PUBLIC_DATABASE_URL/,
      /NEXT_PUBLIC_API_KEY/,
    ];

    for (const filePath of allFiles) {
      const content = fs.readFileSync(filePath, 'utf-8');
      for (const pattern of forbiddenPatterns) {
        assert.ok(!pattern.test(content), `Secret pattern ${pattern} detected in ${filePath}`);
      }
    }
  });
});
