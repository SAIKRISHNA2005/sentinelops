/**
 * Automated Verification Suite for SentinelOps Governance and Contracts
 * Verifies .gitignore rules, contract invariants, fixture schemas,
 * native TypeScript contract loading, canonical doc privacy, and zero secrets.
 * 
 * Run with: node tests/governance-verification.test.mjs
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT_DIR = process.cwd();

// Appendix Q.3 Invariants Regexes
const INCIDENT_NUMBER_REGEX = /^INC-\d{4}$/;
const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ISO_8601_UTC_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;

test('Suite 1: .gitignore rules and repository hygiene', () => {
  const gitignorePath = path.join(ROOT_DIR, '.gitignore');
  assert.ok(fs.existsSync(gitignorePath), '.gitignore must exist in repository root');

  const content = fs.readFileSync(gitignorePath, 'utf-8');
  const lines = content
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));

  // Helper matching logic for simple gitignore patterns
  const matches = (pattern, filePath) => {
    if (pattern.startsWith('!')) return false;
    if (pattern.endsWith('/')) {
      const dirPattern = pattern.slice(0, -1);
      return filePath.startsWith(dirPattern + '/') || filePath === dirPattern;
    }
    if (pattern.startsWith('*.')) {
      const ext = pattern.slice(1);
      return filePath.endsWith(ext);
    }
    if (pattern.endsWith('*')) {
      const prefix = pattern.slice(0, -1);
      return filePath.startsWith(prefix);
    }
    return filePath === pattern || filePath.endsWith('/' + pattern);
  };

  const isIgnored = (filePath) => {
    // Check negation rules first
    for (const line of lines) {
      if (line.startsWith('!') && matches(line.slice(1), filePath)) {
        return false;
      }
    }
    for (const line of lines) {
      if (!line.startsWith('!') && matches(line, filePath)) {
        return true;
      }
    }
    return false;
  };

  // 1. Critical files that MUST be ignored
  const sensitiveFiles = [
    '.env',
    '.env.local',
    '.env.production',
    'id_rsa',
    'id_ed25519',
    'auth.key',
    'cert.pem',
    'database.dump',
    'app.log',
    'npm-debug.log',
    'dist/index.js',
    '.next/server/app.js',
    'node_modules/dotenv/index.js',
    'terraform.tfstate',
    'terraform.tfvars',
    'kubeconfig',
    'admin.kubeconfig',
    'demo.mp4',
    'docs/spec/sentinelops-project-details.md',
    'docs/research/SentinelOps-Cloud-Free-Tier-and-Proof-Report.md',
    'docs/prompts/SentinelOps-Prompts-Part1-Phases-00-06.md'
  ];

  for (const file of sensitiveFiles) {
    assert.strictEqual(
      isIgnored(file),
      true,
      `Expected ${file} to be IGNORED by .gitignore`
    );
  }

  // 2. Files that MUST remain tracked
  const trackedFiles = [
    '.env.example',
    'packages/contracts/package.json',
    'AGENTS.md',
    'STATUS.md',
    'README.md',
    'SECURITY.md',
    'docs/governance/team-agreement.md',
    'docs/governance/repository-governance.md',
    'docs/governance/cloud-eligibility-and-cost-policy.md',
    'docs/governance/secret-management-policy.md',
    'docs/team/governance-and-contracts-handoff.md',
    'docs/acceptance-matrix.md'
  ];

  for (const file of trackedFiles) {
    assert.strictEqual(
      isIgnored(file),
      false,
      `Expected ${file} to remain TRACKED (not ignored)`
    );
  }
});

test('Suite 2: Contract schemas and Appendix Q.3 data invariants', () => {
  // Check health fixture
  const healthPath = path.join(ROOT_DIR, 'packages/contracts/fixtures/health-response.fixture.json');
  assert.ok(fs.existsSync(healthPath), 'Health fixture must exist');
  const health = JSON.parse(fs.readFileSync(healthPath, 'utf-8'));
  assert.strictEqual(health.status, 'ok');
  assert.strictEqual(health.profile, 'hosted_fixture');
  assert.strictEqual(health.workerEnabled, false, 'Profile H must have workerEnabled=false');
  assert.match(health.timestamp, ISO_8601_UTC_REGEX, 'Timestamp must be ISO-8601 UTC');

  // Check bad-deployment incident fixture (INC-0001)
  const incidentPath = path.join(
    ROOT_DIR,
    'packages/contracts/fixtures/incident-bad-deployment.fixture.json'
  );
  assert.ok(fs.existsSync(incidentPath), 'Incident bad-deployment fixture must exist');
  const incident = JSON.parse(fs.readFileSync(incidentPath, 'utf-8'));

  // Invariant 1: Incident number sequence
  assert.match(
    incident.incidentNumber,
    INCIDENT_NUMBER_REGEX,
    'incidentNumber must match INC-\\d{4}'
  );
  assert.strictEqual(incident.incidentNumber, 'INC-0001');

  // Invariant 2: UUID v4 primary keys
  assert.match(incident.id, UUID_V4_REGEX, 'id must be a valid UUID v4');
  assert.match(incident.serviceId, UUID_V4_REGEX, 'serviceId must be a valid UUID v4');
  for (const evId of incident.evidenceIds) {
    assert.match(evId, UUID_V4_REGEX, 'evidenceId must be a valid UUID v4');
  }

  // Invariant 3: ISO-8601 UTC timestamps
  assert.match(incident.detectedAt, ISO_8601_UTC_REGEX, 'detectedAt must be UTC ISO-8601');
  assert.match(incident.updatedAt, ISO_8601_UTC_REGEX, 'updatedAt must be UTC ISO-8601');

  // Invariant 4: Integer version property for optimistic locking
  assert.strictEqual(typeof incident.version, 'number');
  assert.ok(Number.isInteger(incident.version) && incident.version >= 1);

  // Invariant 5: Lowercase environment names
  assert.strictEqual(incident.environment, 'production');
  assert.ok(['production', 'staging', 'development'].includes(incident.environment));

  // Invariant 6: Truthful fixture labeling
  assert.strictEqual(incident.isFixture, true, 'isFixture must be strictly true');

  // Check scenario list fixture
  const scenarioPath = path.join(ROOT_DIR, 'packages/contracts/fixtures/scenario-list.fixture.json');
  assert.ok(fs.existsSync(scenarioPath), 'Scenario list fixture must exist');
  const scenarios = JSON.parse(fs.readFileSync(scenarioPath, 'utf-8'));
  assert.ok(Array.isArray(scenarios) && scenarios.length >= 3);
  for (const sc of scenarios) {
    assert.ok(sc.id, 'Scenario must have id');
    assert.ok(sc.title, 'Scenario must have title');
    assert.strictEqual(sc.isSimulatedOnly, true, 'Scenario must be simulated only');
  }

  // Check 409 conflict error fixture
  const error409Path = path.join(ROOT_DIR, 'packages/contracts/fixtures/api-error-409.fixture.json');
  assert.ok(fs.existsSync(error409Path), '409 error fixture must exist');
  const err409 = JSON.parse(fs.readFileSync(error409Path, 'utf-8'));
  assert.strictEqual(err409.statusCode, 409);
  assert.strictEqual(err409.error, 'Conflict');
  assert.match(err409.timestamp, ISO_8601_UTC_REGEX);

  // Check 404 not found error fixture
  const error404Path = path.join(ROOT_DIR, 'packages/contracts/fixtures/api-error-404.fixture.json');
  assert.ok(fs.existsSync(error404Path), '404 error fixture must exist');
  const err404 = JSON.parse(fs.readFileSync(error404Path, 'utf-8'));
  assert.strictEqual(err404.statusCode, 404);
  assert.strictEqual(err404.error, 'Not Found');
  assert.match(err404.timestamp, ISO_8601_UTC_REGEX);
});

test('Suite 3: Zero-Secrets and Security Leak Scan', () => {
  const filesToCheck = [
    '.env.example',
    'SECURITY.md',
    'AGENTS.md',
    'STATUS.md',
    'README.md',
    'docs/governance/team-agreement.md',
    'docs/governance/repository-governance.md',
    'docs/governance/cloud-eligibility-and-cost-policy.md',
    'docs/governance/secret-management-policy.md',
    'docs/contracts/api-contracts.md',
    'docs/team/governance-and-contracts-handoff.md',
    'docs/acceptance-matrix.md',
    'proof/README.md',
    'proof/manifest.json'
  ];

  const forbiddenPatterns = [
    /AKIA[0-9A-Z]{16}/, // AWS Access Key ID
    /ghp_[0-9a-zA-Z]{36}/, // GitHub Personal Access Token
    /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, // Private Key Block
    /sb_secret_[a-zA-Z0-9_-]{20,}/, // Real Supabase Secret (not placeholder)
    /postgres:\/\/postgres:[a-zA-Z0-9_]{10,}@/ // Real database connection passwords
  ];

  for (const relPath of filesToCheck) {
    const fullPath = path.join(ROOT_DIR, relPath);
    assert.ok(fs.existsSync(fullPath), `File ${relPath} must exist`);
    const content = fs.readFileSync(fullPath, 'utf-8');

    for (const pattern of forbiddenPatterns) {
      assert.strictEqual(
        pattern.test(content),
        false,
        `File ${relPath} matched forbidden secret pattern: ${pattern}`
      );
    }
  }
});

test('Suite 4: Native TypeScript Contract Loading & Exports', async () => {
  // Verifies that Node 24 native TypeScript type stripping successfully loads the contracts entrypoint
  const indexPath = path.join(ROOT_DIR, 'packages/contracts/src/index.ts');
  assert.ok(fs.existsSync(indexPath), 'Contracts index.ts must exist');

  const contractsModule = await import(pathToFileURL(indexPath).href);
  assert.ok(contractsModule.INCIDENT_NUMBER_REGEX instanceof RegExp, 'INCIDENT_NUMBER_REGEX must be exported');
  assert.ok(contractsModule.UUID_V4_REGEX instanceof RegExp, 'UUID_V4_REGEX must be exported');
  assert.ok(contractsModule.ISO_8601_UTC_REGEX instanceof RegExp, 'ISO_8601_UTC_REGEX must be exported');
});

test('Suite 5: Canonical Reference Documents Local Availability & Privacy', () => {
  // Verifies that the five canonical reference documents exist on local disk for Antigravity,
  // but are confirmed excluded from Git commits via .gitignore.
  const canonicalFiles = [
    'docs/spec/sentinelops-project-details.md',
    'docs/research/SentinelOps-Cloud-Free-Tier-and-Proof-Report.md',
    'docs/prompts/SentinelOps-Prompts-Part1-Phases-00-06.md',
    'docs/prompts/SentinelOps-Prompts-Part2-Phases-07-13.md',
    'docs/prompts/SentinelOps-Prompts-Part3-Phases-14-19.md'
  ];

  const gitignoreContent = fs.readFileSync(path.join(ROOT_DIR, '.gitignore'), 'utf-8');
  const isCI = process.env.CI === 'true' || process.env.GITHUB_ACTIONS === 'true';

  for (const relPath of canonicalFiles) {
    const fullPath = path.join(ROOT_DIR, relPath);
    if (!isCI) {
      assert.ok(
        fs.existsSync(fullPath),
        `Canonical reference document ${relPath} must exist locally for Antigravity access`
      );
    }
  }

  assert.ok(
    gitignoreContent.includes('docs/spec/sentinelops-project-details.md'),
    '.gitignore must explicitly exclude docs/spec/sentinelops-project-details.md'
  );
  assert.ok(
    gitignoreContent.includes('docs/research/SentinelOps-Cloud-Free-Tier-and-Proof-Report.md'),
    '.gitignore must explicitly exclude docs/research/SentinelOps-Cloud-Free-Tier-and-Proof-Report.md'
  );
  assert.ok(
    gitignoreContent.includes('docs/prompts/'),
    '.gitignore must explicitly exclude docs/prompts/'
  );
});
