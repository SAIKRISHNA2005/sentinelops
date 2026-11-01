/**
 * Automated Verification Suite: Hosted Cloud Deployment & Backend Smoke Architecture
 * Traceability: Spec Section 4, Section 28, ADR-005 (Profile H Architecture), ADR-006 (Simulated Remediation)
 * Author: Sai Krishnaa (Backend & Platform Lead)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();

describe('Suite 1: Profile H Backend Architecture & Worker Invariants', () => {
  it('must declare Profile H non-worker contract in configuration templates', () => {
    const envExamplePath = path.join(ROOT_DIR, '.env.example');
    assert.ok(fs.existsSync(envExamplePath), '.env.example must exist');
    const content = fs.readFileSync(envExamplePath, 'utf8');
    assert.ok(content.includes('DEMO_EXECUTION_PROFILE=local_compose'), 'must declare default profile');
    assert.ok(content.includes('WORKER_ENABLED='), 'must declare WORKER_ENABLED setting');
  });

  it('must enforce simulation-only remediation contract invariant', () => {
    const actionCatalogPath = path.join(ROOT_DIR, 'services', 'api', 'src', 'remediation', 'action-catalog.ts');
    assert.ok(fs.existsSync(actionCatalogPath), 'action-catalog.ts must exist');
    const content = fs.readFileSync(actionCatalogPath, 'utf8');
    assert.ok(content.includes('simulate_remediation'), 'must contain simulate_remediation schema');
  });
});

describe('Suite 2: Render API Container & Health Probe Configuration', () => {
  const renderYamlPath = path.join(ROOT_DIR, 'infra', 'render', 'render.yaml');
  const renderReadmePath = path.join(ROOT_DIR, 'infra', 'render', 'README.md');
  const dockerfilePath = path.join(ROOT_DIR, 'services', 'api', 'Dockerfile');

  it('render.yaml must declare Docker web service with liveness health check', () => {
    assert.ok(fs.existsSync(renderYamlPath), 'render.yaml must exist');
    const content = fs.readFileSync(renderYamlPath, 'utf8');
    assert.ok(content.includes('name: sentinelops-api'), 'must name service sentinelops-api');
    assert.ok(content.includes('runtime: docker'), 'must declare docker runtime');
    assert.ok(content.includes('healthCheckPath: /health/liveness'), 'must configure /health/liveness probe');
    assert.ok(content.includes('WORKER_ENABLED'), 'must define WORKER_ENABLED env var');
  });

  it('infra/render/README.md must document free-tier cold-start and memory ceilings', () => {
    assert.ok(fs.existsSync(renderReadmePath), 'infra/render/README.md must exist');
    const content = fs.readFileSync(renderReadmePath, 'utf8');
    assert.ok(content.includes('512 MB'), 'must document 512 MB RAM ceiling');
    assert.ok(content.includes('Cold-Start'), 'must document cold start behavior');
    assert.ok(content.includes('/health/liveness'), 'must document liveness endpoint');
  });

  it('services/api/Dockerfile must declare HEALTHCHECK and non-root USER node', () => {
    assert.ok(fs.existsSync(dockerfilePath), 'Dockerfile must exist');
    const content = fs.readFileSync(dockerfilePath, 'utf8');
    assert.ok(content.includes('HEALTHCHECK'), 'must define container HEALTHCHECK');
    assert.ok(content.includes('USER node'), 'must enforce non-root user');
  });
});

describe('Suite 3: Hosted Supabase & Upstash Infrastructure Specifications', () => {
  it('must document Supabase transaction pooler port 6543 and Upstash REST in deployment guide', () => {
    const credsPath = path.join(ROOT_DIR, 'docs', 'setup', 'SentinelOps-Credential-Setup-Guide.md');
    assert.ok(fs.existsSync(credsPath), 'Credential setup guide must exist');
    const content = fs.readFileSync(credsPath, 'utf8');
    assert.ok(content.includes('6543'), 'must document Supabase transaction pooler port 6543');
    assert.ok(content.includes('UPSTASH_REDIS_REST_URL'), 'must document Upstash REST URL');
  });
});

describe('Suite 4: Automated Hosted Smoke Test Runner & Workflow Definition', () => {
  const smokeRunnerPath = path.join(ROOT_DIR, 'scripts', 'test-hosted-backend-smoke.mjs');
  const workflowPath = path.join(ROOT_DIR, '.github', 'workflows', 'deploy-render-smoke.yml');

  it('scripts/test-hosted-backend-smoke.mjs must exist and verify core probes', () => {
    assert.ok(fs.existsSync(smokeRunnerPath), 'test-hosted-backend-smoke.mjs must exist');
    const content = fs.readFileSync(smokeRunnerPath, 'utf8');
    assert.ok(content.includes('/health/liveness'), 'must check liveness probe');
    assert.ok(content.includes('/health/ping'), 'must check ping probe');
    assert.ok(content.includes('/api/v1/services'), 'must check services catalog');
    assert.ok(content.includes('/api/v1/incidents'), 'must check incidents index');
    assert.ok(content.includes('OPTIONS'), 'must check CORS preflight');
  });

  it('deploy-render-smoke.yml must define workflow_dispatch trigger with target_url input', () => {
    assert.ok(fs.existsSync(workflowPath), 'deploy-render-smoke.yml must exist');
    const content = fs.readFileSync(workflowPath, 'utf8');
    assert.ok(content.includes('workflow_dispatch:'), 'must support manual trigger');
    assert.ok(content.includes('target_url:'), 'must support target_url parameter');
  });
});

describe('Suite 5: RBAC Execution Boundary on Backend Endpoints', () => {
  it('action catalog must evaluate preconditions and reject unauthorized mutations', async () => {
    const { evaluatePreconditions, validateActionParams } = await import('../services/api/src/remediation/action-catalog.ts');
    assert.strictEqual(typeof evaluatePreconditions, 'function');
    assert.strictEqual(typeof validateActionParams, 'function');

    const result = evaluatePreconditions('restart_demo_service', 'checkout-service', {});
    assert.ok(Array.isArray(result));
    assert.ok(result.length > 0);
  });
});

describe('Suite 6: Zero Secrets Scan Across Deployment Artifacts', () => {
  const filesToScan = [
    'infra/render/render.yaml',
    'infra/render/README.md',
    'scripts/test-hosted-backend-smoke.mjs',
    '.github/workflows/deploy-render-smoke.yml',
  ];

  const forbiddenPatterns = [
    /ghp_[a-zA-Z0-9]{36}/,
    /github_pat_[a-zA-Z0-9_]{82}/,
    /-----BEGIN (RSA |EC )?PRIVATE KEY-----/,
    /AKIA[0-9A-Z]{16}/,
    /eyJhbGciOi/,
    /postgresql:\/\/[^:]+:[^@]+@/,
  ];

  it('must contain zero plaintext credentials or database passwords', () => {
    for (const file of filesToScan) {
      const fullPath = path.join(ROOT_DIR, file);
      if (!fs.existsSync(fullPath)) continue;
      const content = fs.readFileSync(fullPath, 'utf8');
      for (const pattern of forbiddenPatterns) {
        assert.ok(!pattern.test(content), `Found forbidden secret pattern ${pattern} in ${file}`);
      }
    }
  });
});