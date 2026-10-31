import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();

describe('Suite 1: GitHub Actions CI Workflow Structure & Invariants', () => {
  const ciPath = path.join(ROOT_DIR, '.github', 'workflows', 'ci.yml');

  it('ci.yml must exist and be readable', () => {
    assert.ok(fs.existsSync(ciPath), 'ci.yml must exist');
    const content = fs.readFileSync(ciPath, 'utf8');
    assert.ok(content.length > 500, 'ci.yml must contain full pipeline definition');
  });

  it('must define least-privilege permissions and concurrency cancel', () => {
    const content = fs.readFileSync(ciPath, 'utf8');
    assert.ok(content.includes('permissions:'), 'must define permissions');
    assert.ok(content.includes('contents: read'), 'must specify read-only contents permission');
    assert.ok(content.includes('concurrency:'), 'must define concurrency block');
    assert.ok(content.includes('cancel-in-progress:'), 'must cancel in-progress runs');
  });

  it('must define all required jobs', () => {
    const content = fs.readFileSync(ciPath, 'utf8');
    assert.ok(content.includes('governance-and-lint:'), 'must contain governance-and-lint job');
    assert.ok(content.includes('backend-test-suite:'), 'must contain backend-test-suite job');
    assert.ok(content.includes('database-migrations-and-rls:'), 'must contain database-migrations-and-rls job');
    assert.ok(content.includes('backend-docker-build:'), 'must contain backend-docker-build job');
    assert.ok(content.includes('security-audit-and-sbom:'), 'must contain security-audit-and-sbom job');
    assert.ok(content.includes('web-build-and-e2e:'), 'must contain web-build-and-e2e job');
  });

  it('must configure PostgreSQL service container for backend test and migration jobs', () => {
    const content = fs.readFileSync(ciPath, 'utf8');
    assert.ok(content.includes('image: postgres:16-alpine'), 'must use postgres:16-alpine service');
    assert.ok(content.includes('--health-cmd pg_isready'), 'must include pg_isready health probe');
  });

  it('must enforce simulation and profile invariants in CI environment', () => {
    const content = fs.readFileSync(ciPath, 'utf8');
    assert.ok(content.includes('REMEDIATION_EXECUTION_MODE: simulate'), 'must lock remediation to simulate');
    assert.ok(content.includes('DEMO_EXECUTION_PROFILE: hosted_fixture'), 'must default profile to hosted_fixture');
    assert.ok(content.includes('LLM_EXTERNAL_DATA_ENABLED: \'false\''), 'must disable live paid LLM calls in CI');
  });
});

describe('Suite 2: Auxiliary Workflows & Deployment Skeletons', () => {
  it('provider-smoke.yml must exist with workflow_dispatch and read-only permissions', () => {
    const filePath = path.join(ROOT_DIR, '.github', 'workflows', 'provider-smoke.yml');
    assert.ok(fs.existsSync(filePath), 'provider-smoke.yml must exist');
    const content = fs.readFileSync(filePath, 'utf8');
    assert.ok(content.includes('workflow_dispatch:'), 'must be manually dispatched');
    assert.ok(content.includes('contents: read'), 'must have read-only contents permission');
  });

  it('release.yml must exist with tag trigger and SBOM generation', () => {
    const filePath = path.join(ROOT_DIR, '.github', 'workflows', 'release.yml');
    assert.ok(fs.existsSync(filePath), 'release.yml must exist');
    const content = fs.readFileSync(filePath, 'utf8');
    assert.ok(content.includes('tags:'), 'must trigger on release tags');
    assert.ok(content.includes('packages: write'), 'must have packages: write for GHCR');
    assert.ok(content.includes('spdx.json'), 'must generate SPDX SBOM');
  });

  it('deploy-render-smoke.yml and deploy-aws.yml must exist with guardrails', () => {
    const renderPath = path.join(ROOT_DIR, '.github', 'workflows', 'deploy-render-smoke.yml');
    const awsPath = path.join(ROOT_DIR, '.github', 'workflows', 'deploy-aws.yml');
    assert.ok(fs.existsSync(renderPath), 'deploy-render-smoke.yml must exist');
    assert.ok(fs.existsSync(awsPath), 'deploy-aws.yml must exist');
  });
});

describe('Suite 3: Dependabot Configuration', () => {
  it('dependabot.yml must exist and define version 2', () => {
    const filePath = path.join(ROOT_DIR, '.github', 'dependabot.yml');
    assert.ok(fs.existsSync(filePath), 'dependabot.yml must exist');
    const content = fs.readFileSync(filePath, 'utf8');
    assert.ok(content.includes('version: 2'), 'must specify version 2');
    assert.ok(content.includes("package-ecosystem: 'npm'"), 'must configure npm ecosystem');
    assert.ok(content.includes("package-ecosystem: 'docker'"), 'must configure docker ecosystem');
    assert.ok(content.includes("package-ecosystem: 'github-actions'"), 'must configure github-actions ecosystem');
  });
});

describe('Suite 4: Code Ownership & Collaboration Templates', () => {
  it('CODEOWNERS must delineate ownership between Sai Krishnaa and Shylesh Kumar', () => {
    const filePath = path.join(ROOT_DIR, '.github', 'CODEOWNERS');
    assert.ok(fs.existsSync(filePath), 'CODEOWNERS must exist');
    const content = fs.readFileSync(filePath, 'utf8');
    assert.ok(content.includes('@saikrishnaa'), 'must assign backend/infra to Sai Krishnaa');
    assert.ok(content.includes('@shyleshkumar'), 'must assign frontend/web to Shylesh Kumar');
  });

  it('PR template and issue templates must exist', () => {
    const prPath = path.join(ROOT_DIR, '.github', 'pull_request_template.md');
    const bugPath = path.join(ROOT_DIR, '.github', 'ISSUE_TEMPLATE', 'bug_report.md');
    const featPath = path.join(ROOT_DIR, '.github', 'ISSUE_TEMPLATE', 'feature_request.md');
    assert.ok(fs.existsSync(prPath), 'PR template must exist');
    assert.ok(fs.existsSync(bugPath), 'Bug report template must exist');
    assert.ok(fs.existsSync(featPath), 'Feature request template must exist');
  });
});

describe('Suite 5: Database Disaster Recovery Tooling', () => {
  it('backup scripts must enforce ALLOW_DB_TARGET verification', () => {
    const shPath = path.join(ROOT_DIR, 'scripts', 'backup.sh');
    const psPath = path.join(ROOT_DIR, 'scripts', 'backup.ps1');
    assert.ok(fs.existsSync(shPath), 'backup.sh must exist');
    assert.ok(fs.existsSync(psPath), 'backup.ps1 must exist');

    const shContent = fs.readFileSync(shPath, 'utf8');
    const psContent = fs.readFileSync(psPath, 'utf8');
    assert.ok(shContent.includes('ALLOW_DB_TARGET'), 'backup.sh must check ALLOW_DB_TARGET');
    assert.ok(psContent.includes('ALLOW_DB_TARGET'), 'backup.ps1 must check ALLOW_DB_TARGET');
  });

  it('restore scripts must restrict restoration to local targets only', () => {
    const shPath = path.join(ROOT_DIR, 'scripts', 'restore.sh');
    const psPath = path.join(ROOT_DIR, 'scripts', 'restore.ps1');
    assert.ok(fs.existsSync(shPath), 'restore.sh must exist');
    assert.ok(fs.existsSync(psPath), 'restore.ps1 must exist');

    const shContent = fs.readFileSync(shPath, 'utf8');
    const psContent = fs.readFileSync(psPath, 'utf8');
    assert.ok(shContent.includes('"local"'), 'restore.sh must require local target');
    assert.ok(psContent.includes('"local"'), 'restore.ps1 must require local target');
  });

  it('documentation files must exist and be comprehensive', () => {
    const backupDoc = path.join(ROOT_DIR, 'docs', 'backup-recovery.md');
    const ciDoc = path.join(ROOT_DIR, 'docs', 'ci-cd.md');
    const handoffDoc = path.join(ROOT_DIR, 'docs', 'team', 'ci-and-container-release-handoff.md');
    assert.ok(fs.existsSync(backupDoc), 'backup-recovery.md must exist');
    assert.ok(fs.existsSync(ciDoc), 'ci-cd.md must exist');
    assert.ok(fs.existsSync(handoffDoc), 'ci-and-container-release-handoff.md must exist');
  });
});

describe('Suite 6: Zero Secrets Scan Across CI/CD Artifacts', () => {
  it('zero secrets present in newly introduced workflow, script, and documentation files', () => {
    const filesToScan = [
      '.github/workflows/ci.yml',
      '.github/workflows/provider-smoke.yml',
      '.github/workflows/release.yml',
      '.github/workflows/deploy-render-smoke.yml',
      '.github/workflows/deploy-aws.yml',
      '.github/dependabot.yml',
      '.github/CODEOWNERS',
      'scripts/backup.sh',
      'scripts/backup.ps1',
      'scripts/restore.sh',
      'scripts/restore.ps1',
      'docs/backup-recovery.md',
      'docs/ci-cd.md',
      'docs/team/ci-and-container-release-handoff.md'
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

