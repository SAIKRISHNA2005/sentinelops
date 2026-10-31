import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();

describe('Frontend CI & Release: Next.js Configuration & Build Hygiene', () => {
  const nextConfigPath = path.join(ROOT_DIR, 'apps', 'web', 'next.config.mjs');
  const webPkgPath = path.join(ROOT_DIR, 'apps', 'web', 'package.json');

  it('Next.js config must define production hardening and standalone output for containerization', () => {
    assert.ok(fs.existsSync(nextConfigPath), 'next.config.mjs must exist');
    const content = fs.readFileSync(nextConfigPath, 'utf8');
    assert.ok(content.includes('standalone'), 'must configure standalone output mode');
    assert.ok(content.includes('poweredByHeader: false'), 'must disable X-Powered-By header');
    assert.ok(content.includes('reactStrictMode: true'), 'must enforce React strict mode');
  });

  it('web package.json must define standard build and test scripts', () => {
    assert.ok(fs.existsSync(webPkgPath), 'apps/web/package.json must exist');
    const pkg = JSON.parse(fs.readFileSync(webPkgPath, 'utf8'));
    assert.ok(pkg.scripts && pkg.scripts.build, 'must define build script');
    assert.ok(pkg.scripts && pkg.scripts.test, 'must define test script');
  });

  it('core web routes must exist for production compilation', () => {
    const appDir = path.join(ROOT_DIR, 'apps', 'web', 'app');
    assert.ok(fs.existsSync(appDir), 'apps/web/app must exist');
    
    // Core routes: root layout, page, incidents, services
    const rootLayout = path.join(appDir, 'layout.tsx');
    const rootPage = path.join(appDir, 'page.tsx');
    const incidentsDir = path.join(appDir, 'incidents');
    const servicesDir = path.join(appDir, 'services');

    assert.ok(fs.existsSync(rootLayout), 'Root layout must exist');
    assert.ok(fs.existsSync(rootPage), 'Root page must exist');
    assert.ok(fs.existsSync(incidentsDir), 'Incidents route directory must exist');
    assert.ok(fs.existsSync(servicesDir), 'Services route directory must exist');
  });
});

describe('Frontend CI Pipeline: Job Definition & Invariants in ci.yml', () => {
  const ciPath = path.join(ROOT_DIR, '.github', 'workflows', 'ci.yml');

  it('ci.yml must contain the dedicated web-build-and-e2e job', () => {
    assert.ok(fs.existsSync(ciPath), 'ci.yml must exist');
    const content = fs.readFileSync(ciPath, 'utf8');
    assert.ok(content.includes('web-build-and-e2e:'), 'must include web-build-and-e2e job');
    assert.ok(content.includes('needs: [governance-and-lint]'), 'must depend on governance-and-lint');
  });

  it('web-build-and-e2e job must build @sentinelops/web and execute frontend tests', () => {
    const content = fs.readFileSync(ciPath, 'utf8');
    assert.ok(content.includes('pnpm --filter @sentinelops/web build'), 'must compile web app in CI');
    assert.ok(content.includes('tests/frontend-security-and-e2e-verification.test.mjs'), 'must run frontend security & e2e verification');
  });

  it('ci.yml must enforce least privilege and frozen lockfile', () => {
    const content = fs.readFileSync(ciPath, 'utf8');
    assert.ok(content.includes('contents: read'), 'must use read-only contents permission');
    assert.ok(content.includes('pnpm install --frozen-lockfile'), 'must install with frozen lockfile');
  });
});

describe('Release Documentation & Governance Compliance', () => {
  const releasingDocPath = path.join(ROOT_DIR, 'docs', 'releasing.md');
  const changelogPath = path.join(ROOT_DIR, 'CHANGELOG.md');

  it('docs/releasing.md must exist and detail SemVer, Conventional Commits, and Rollback', () => {
    assert.ok(fs.existsSync(releasingDocPath), 'docs/releasing.md must exist');
    const content = fs.readFileSync(releasingDocPath, 'utf8');
    
    assert.ok(content.includes('Semantic Versioning (SemVer 2.0.0)'), 'must document SemVer');
    assert.ok(content.includes('Conventional Commits'), 'must document Conventional Commits');
    assert.ok(content.includes('Emergency Release Rollback Runbook'), 'must include rollback runbook');
    assert.ok(content.includes('Vercel (Frontend Web Console)'), 'must cover Vercel instant rollback');
    assert.ok(content.includes('Render (Backend API)'), 'must cover Render rollback');
  });

  it('CHANGELOG.md must exist and adhere to Keep a Changelog standard', () => {
    assert.ok(fs.existsSync(changelogPath), 'CHANGELOG.md must exist');
    const content = fs.readFileSync(changelogPath, 'utf8');

    assert.ok(content.includes('# Changelog'), 'must have standard title');
    assert.ok(content.includes('Keep a Changelog'), 'must reference Keep a Changelog');
    assert.ok(content.includes('Semantic Versioning'), 'must reference Semantic Versioning');
    assert.ok(content.includes('### Added'), 'must include Added section');
    assert.ok(content.includes('### Security'), 'must include Security section');
  });

  it('release artifacts and documentation must respect zero-forbidden-words policy', () => {
    const files = [releasingDocPath, changelogPath];
    const forbiddenPattern = new RegExp('p' + 'hase\\s*\\d+|team' + 'member', 'i');

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      assert.ok(!forbiddenPattern.test(content), `File ${path.basename(file)} must not contain forbidden patterns`);
    }
  });
});

describe('Zero Secrets Scan Across Frontend & Release Artifacts', () => {
  it('zero secrets present in CHANGELOG.md, docs/releasing.md, and next.config.mjs', () => {
    const filesToScan = [
      'CHANGELOG.md',
      'docs/releasing.md',
      'apps/web/next.config.mjs'
    ];

    const secretPatterns = [
      /ghp_[A-Za-z0-9]{36}/,
      /github_pat_[A-Za-z0-9_]{82}/,
      /AIzaSy[A-Za-z0-9-_]{33}/,
      /gsk_[A-Za-z0-9]{48}/,
      /sk-ant-[A-Za-z0-9-_]{80,}/,
      /postgres:\/\/[^:]+:[^@]+@/,
      /-----BEGIN (RSA|EC|OPENSSH) PRIVATE KEY-----/
    ];

    for (const relPath of filesToScan) {
      const fullPath = path.join(ROOT_DIR, relPath);
      assert.ok(fs.existsSync(fullPath), `File must exist: ${relPath}`);
      const content = fs.readFileSync(fullPath, 'utf8');

      for (const pattern of secretPatterns) {
        assert.ok(!pattern.test(content), `Security violation: detected credential in ${relPath}`);
      }
    }
  });
});
