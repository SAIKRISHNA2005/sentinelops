/**
 * Automated Verification Suite for Phase 02 / 03 Foundation Alignment
 * Verifies root workspace manifests, packages/config, packages/core,
 * packages/telemetry, packages/testing, and scripts tooling.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = process.cwd();

describe('Suite 1: Root Workspace & Toolchain Configuration', () => {
  it('root package.json must exist with pinned engines and pnpm packageManager', () => {
    const pkgPath = path.join(REPO_ROOT, 'package.json');
    assert.ok(fs.existsSync(pkgPath), 'package.json must exist');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
    assert.equal(pkg.name, 'sentinelops');
    assert.equal(pkg.private, true);
    assert.ok(pkg.packageManager && pkg.packageManager.startsWith('pnpm@10'), 'packageManager must pin pnpm 10');
    assert.ok(pkg.engines && pkg.engines.node.includes('24'), 'Node engine must specify Node 24');
  });

  it('pnpm-workspace.yaml, .nvmrc, .npmrc, and tsconfig.base.json must exist', () => {
    assert.ok(fs.existsSync(path.join(REPO_ROOT, 'pnpm-workspace.yaml')), 'pnpm-workspace.yaml must exist');
    assert.ok(fs.existsSync(path.join(REPO_ROOT, '.nvmrc')), '.nvmrc must exist');
    assert.ok(fs.existsSync(path.join(REPO_ROOT, '.npmrc')), '.npmrc must exist');
    assert.ok(fs.existsSync(path.join(REPO_ROOT, 'tsconfig.base.json')), 'tsconfig.base.json must exist');

    const nvmrc = fs.readFileSync(path.join(REPO_ROOT, '.nvmrc'), 'utf-8').trim();
    assert.ok(nvmrc.startsWith('24'), '.nvmrc must specify Node 24');

    const baseTs = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'tsconfig.base.json'), 'utf-8'));
    assert.equal(baseTs.compilerOptions.strict, true, 'Base TypeScript config must enforce strict mode');
  });
});

describe('Suite 2: packages/config Zod Environment Validation', () => {
  it('validates server config with safe defaults and fail-fast remediation lock', async () => {
    const { validateServerConfig, maskSecrets } = await import('../packages/config/src/server.ts');

    const validEnv = {
      PORT: '3001',
      NODE_ENV: 'test',
      REMEDIATION_EXECUTION_MODE: 'simulate',
    };
    const parsed = validateServerConfig(validEnv);
    assert.equal(parsed.PORT, 3001);
    assert.equal(parsed.REMEDIATION_EXECUTION_MODE, 'simulate');

    // Negative verification: REMEDIATION_EXECUTION_MODE must never be 'execute' or 'live'
    assert.throws(
      () => validateServerConfig({ REMEDIATION_EXECUTION_MODE: 'live_execute' }),
      /validation failed/
    );

    // Negative verification: optional provider keys missing must NEVER block startup
    const missingKeysEnv = { REMEDIATION_EXECUTION_MODE: 'simulate' };
    assert.doesNotThrow(() => validateServerConfig(missingKeysEnv));

    // Secret masking
    const masked = maskSecrets({ OPENAI_API_KEY: 'sk-1234567890abcdef', PORT: 3001 });
    assert.ok(String(masked.OPENAI_API_KEY).includes('[REDACTED]'));
    assert.equal(masked.PORT, 3001);
  });

  it('validates browser config and blocks server secret leak', async () => {
    const { validateBrowserConfig } = await import('../packages/config/src/browser.ts');

    const validBrowserEnv = {
      NEXT_PUBLIC_API_BASE_URL: 'http://localhost:3001',
      NEXT_PUBLIC_DEMO_EXECUTION_PROFILE: 'local_compose',
    };
    const parsed = validateBrowserConfig(validBrowserEnv);
    assert.equal(parsed.NEXT_PUBLIC_API_BASE_URL, 'http://localhost:3001');

    // Negative verification: leaking server key in browser env throws security violation
    assert.throws(
      () => validateBrowserConfig({ DATABASE_URL: 'postgres://user:pass@host/db' }),
      /Security Violation/
    );
  });
});

describe('Suite 3: packages/core Invariant Validators & Helpers', () => {
  it('validates Appendix Q.3 invariants and throws on violations', async () => {
    const { assertUuidV4, assertIncidentNumber, assertIso8601Utc, createProblemDetails } = await import('../packages/core/src/index.ts');

    assert.doesNotThrow(() => assertUuidV4('550e8400-e29b-41d4-a716-446655440000'));
    assert.throws(() => assertUuidV4('invalid-id'), /Invariant Violation/);

    assert.doesNotThrow(() => assertIncidentNumber('INC-0042'));
    assert.throws(() => assertIncidentNumber('INC-42'), /Invariant Violation/);

    assert.doesNotThrow(() => assertIso8601Utc('2026-10-29T12:00:00.000Z'));
    assert.throws(() => assertIso8601Utc('2026-10-29 12:00:00'), /Invariant Violation/);

    const problem = createProblemDetails(409, 'Conflict', 'Stale write detected');
    assert.equal(problem.status, 409);
    assert.equal(problem.title, 'Conflict');
  });
});

describe('Suite 4: packages/telemetry Structured Logger & Correlation Tracking', () => {
  it('creates logger and redacts sensitive keys', async () => {
    const { createLogger, redactObject, getCorrelationId } = await import('../packages/telemetry/src/index.ts');

    const sensitiveData = {
      user: 'alice',
      password: 'super-secret-password',
      token: 'jwt-bearer-token',
      nested: {
        authorization: 'Bearer secret123',
        normal: 'visible',
      },
    };
    const redacted = redactObject(sensitiveData);
    assert.equal(redacted.password, '[REDACTED]');
    assert.equal(redacted.token, '[REDACTED]');
    assert.equal(redacted.nested.authorization, '[REDACTED]');
    assert.equal(redacted.nested.normal, 'visible');

    const cid = getCorrelationId({ 'x-request-id': 'req-123' });
    assert.equal(cid, 'req-123');

    const generatedCid = getCorrelationId({});
    assert.ok(generatedCid.length > 10);
  });
});

describe('Suite 5: Verification & Developer Workflow Scripts', () => {
  it('scripts directory must contain verification and setup scripts', () => {
    const scripts = [
      'scripts/verify-phase.ps1',
      'scripts/verify-phase.sh',
      'scripts/check-gitignore.mjs',
      'scripts/check-docs.mjs',
      'scripts/docker-smoke.ps1',
      'scripts/docker-smoke.sh',
      'scripts/setup.ps1',
      'Makefile',
    ];
    for (const s of scripts) {
      assert.ok(fs.existsSync(path.join(REPO_ROOT, s)), `Script missing: ${s}`);
    }
  });

  it('documentation and package READMEs must exist', () => {
    const docFiles = [
      'CONTRIBUTING.md',
      'docs/development.md',
      'docs/configuration.md',
      'docs/runbook.md',
      'docs/troubleshooting.md',
      'apps/web/README.md',
      'apps/web/.env.example',
      'services/api/README.md',
      'services/worker/README.md',
      'services/demo/README.md',
      'database/README.md',
      'packages/contracts/README.md',
      'packages/config/README.md',
      'packages/core/README.md',
      'packages/telemetry/README.md',
      'packages/testing/README.md',
    ];
    for (const d of docFiles) {
      assert.ok(fs.existsSync(path.join(REPO_ROOT, d)), `Documentation file missing: ${d}`);
    }
  });
});

describe('Suite 6: Zero Secrets Scan Across Alignment Artifacts', () => {
  it('no sensitive secret keys or passwords in newly introduced alignment files', () => {
    const newFiles = [
      'package.json',
      'pnpm-workspace.yaml',
      'tsconfig.base.json',
      '.npmrc',
      '.nvmrc',
      'apps/web/.env.example',
      'packages/config/src/server.ts',
      'packages/config/src/browser.ts',
      'packages/core/src/index.ts',
      'packages/telemetry/src/index.ts',
      'packages/testing/src/index.ts',
      'scripts/check-gitignore.mjs',
      'scripts/check-docs.mjs',
    ];

    const forbidden = [
      /AKIA[0-9A-Z]{16}/,
      /ghp_[0-9a-zA-Z]{36}/,
      /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
    ];

    for (const rel of newFiles) {
      const full = path.join(REPO_ROOT, rel);
      if (fs.existsSync(full)) {
        const text = fs.readFileSync(full, 'utf-8');
        for (const pattern of forbidden) {
          assert.equal(pattern.test(text), false, `Zero secrets violation in ${rel}`);
        }
      }
    }
  });
});

