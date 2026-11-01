import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

describe('Suite 1: Vercel Deployment Configuration & Production Headers', () => {
  it('apps/web/vercel.json must exist and declare framework and security headers', () => {
    const vercelConfigPath = path.join(REPO_ROOT, 'apps', 'web', 'vercel.json');
    assert.ok(fs.existsSync(vercelConfigPath), 'apps/web/vercel.json must exist');

    const config = JSON.parse(fs.readFileSync(vercelConfigPath, 'utf8'));
    assert.equal(config.framework, 'nextjs', 'Framework must be nextjs');
    assert.ok(Array.isArray(config.headers), 'Headers array must be defined');

    const routeHeaders = config.headers.find((h) => h.source === '/(.*)');
    assert.ok(routeHeaders, 'Global route header rule for /(.*) must be defined');

    const headerKeys = routeHeaders.headers.map((h) => h.key.toLowerCase());
    assert.ok(headerKeys.includes('x-content-type-options'), 'Must declare X-Content-Type-Options');
    assert.ok(headerKeys.includes('x-frame-options'), 'Must declare X-Frame-Options');
    assert.ok(headerKeys.includes('strict-transport-security'), 'Must declare Strict-Transport-Security');
    assert.ok(headerKeys.includes('referrer-policy'), 'Must declare Referrer-Policy');
  });

  it('docs/vercel-deployment.md must document root directory apps/web and zero-secret policy', () => {
    const docPath = path.join(REPO_ROOT, 'docs', 'vercel-deployment.md');
    assert.ok(fs.existsSync(docPath), 'docs/vercel-deployment.md must exist');

    const content = fs.readFileSync(docPath, 'utf8');
    assert.ok(content.includes('apps/web'), 'Must specify Root Directory as apps/web');
    assert.ok(content.includes('NEXT_PUBLIC_API_BASE_URL'), 'Must document NEXT_PUBLIC_API_BASE_URL');
    assert.ok(content.includes('NEXT_PUBLIC_DEMO_EXECUTION_PROFILE'), 'Must document NEXT_PUBLIC_DEMO_EXECUTION_PROFILE');
    assert.ok(content.includes('hosted_fixture'), 'Must specify hosted_fixture profile');
    assert.ok(content.includes('Zero-Secrets Invariant'), 'Must enforce zero-secrets invariant');
  });
});

describe('Suite 2: Hosted Frontend Smoke Test Runner Mechanics', () => {
  it('scripts/test-hosted-frontend-smoke.mjs must exist and verify core probes', () => {
    const scriptPath = path.join(REPO_ROOT, 'scripts', 'test-hosted-frontend-smoke.mjs');
    assert.ok(fs.existsSync(scriptPath), 'scripts/test-hosted-frontend-smoke.mjs must exist');

    const content = fs.readFileSync(scriptPath, 'utf8');
    assert.ok(content.includes('TARGET_FRONTEND_URL'), 'Must support TARGET_FRONTEND_URL environment variable');
    assert.ok(content.includes('TARGET_BACKEND_URL'), 'Must support TARGET_BACKEND_URL environment variable');
    assert.ok(content.includes('sentinelops-black.vercel.app'), 'Must reference production Vercel default URL');
    assert.ok(content.includes('sentinelops-api-ug89.onrender.com'), 'Must reference production Render backend default URL');
    assert.ok(content.includes('/health/ping'), 'Must verify backend health probe ping');
    assert.ok(content.includes('/incidents'), 'Must verify /incidents route');
    assert.ok(content.includes('/services'), 'Must verify /services route');
    assert.ok(content.includes('/reports'), 'Must verify /reports route');
  });
});

describe('Suite 3: Video A Storyboard & Recording Script Specifications', () => {
  it('docs/video-a-walkthrough.md must declare 8 structured scenes and timing breakdown', () => {
    const videoDocPath = path.join(REPO_ROOT, 'docs', 'video-a-walkthrough.md');
    assert.ok(fs.existsSync(videoDocPath), 'docs/video-a-walkthrough.md must exist');

    const content = fs.readFileSync(videoDocPath, 'utf8');
    assert.ok(content.includes('Scene 1:'), 'Must define Scene 1');
    assert.ok(content.includes('Scene 2:'), 'Must define Scene 2');
    assert.ok(content.includes('Scene 3:'), 'Must define Scene 3');
    assert.ok(content.includes('Scene 4:'), 'Must define Scene 4');
    assert.ok(content.includes('Scene 5:'), 'Must define Scene 5');
    assert.ok(content.includes('Scene 6:'), 'Must define Scene 6');
    assert.ok(content.includes('Scene 7:'), 'Must define Scene 7');
    assert.ok(content.includes('Scene 8:'), 'Must define Scene 8');

    assert.ok(content.includes('Shylesh Kumar'), 'Must credit Shylesh Kumar as lead presenter/director');
    assert.ok(content.includes('Sai Krishnaa'), 'Must credit Sai Krishnaa as platform co-author');
    assert.ok(content.includes('1080p'), 'Must specify 1080p video standard');
    assert.ok(content.includes('INC-0001'), 'Must walk through scenario INC-0001');
    assert.ok(content.includes('ActionGateButton'), 'Must document ActionGateButton demo');
    assert.ok(content.includes('ColdStartRadar'), 'Must document ColdStartRadar demo');
  });
});

describe('Suite 4: Public Viewer Boundary & UI Guardrails', () => {
  it('ActionGateButton component must restrict mutating actions for public viewer', () => {
    const componentPath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'remediation', 'ActionGateButton.tsx');
    assert.ok(fs.existsSync(componentPath), 'ActionGateButton.tsx must exist');

    const content = fs.readFileSync(componentPath, 'utf8');
    assert.ok(content.includes('viewer') || content.includes('canExecute') || content.includes('disabled'), 'Must guard against viewer execution');
    assert.ok(content.includes('SYNTHETIC') || content.includes('Simulation') || content.includes('simulation') || content.includes('simulated'), 'Must reference simulation boundary');
  });

  it('ColdStartRadar component must monitor backend wake up for free tier', () => {
    const radarPath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'system', 'ColdStartRadar.tsx');
    assert.ok(fs.existsSync(radarPath), 'ColdStartRadar.tsx must exist');

    const content = fs.readFileSync(radarPath, 'utf8');
    assert.ok(content.includes('pulse') || content.includes('radar') || content.includes('latency') || content.includes('wake'), 'Must provide radar status');
  });
});

describe('Suite 5: Zero Secrets Scan Across Frontend Deployment Artifacts', () => {
  it('must contain zero plaintext credentials or database secrets', () => {
    const filesToScan = [
      path.join(REPO_ROOT, 'apps', 'web', 'vercel.json'),
      path.join(REPO_ROOT, 'docs', 'vercel-deployment.md'),
      path.join(REPO_ROOT, 'docs', 'video-a-walkthrough.md'),
      path.join(REPO_ROOT, 'scripts', 'test-hosted-frontend-smoke.mjs'),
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
