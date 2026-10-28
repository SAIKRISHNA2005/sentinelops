/**
 * Automated Verification Suite for SentinelOps Phase 00 (TM1 Scope)
 * Verifies .gitignore rules, contract invariants, fixture schemas,
 * native TypeScript contract loading, canonical doc privacy, and zero secrets.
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

test('Phase 00 - Suite 1: .gitignore rules and repository hygiene', () => {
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
      if (line.startsWith('!')) {
        const negated = line.slice(1);
        if (filePath === negated || filePath.endsWith('/' + negated)) {
          return false;
        }
      }
    }
    // Check standard ignore rules
    for (const line of lines) {
      if (matches(line, filePath)) {
        return true;
      }
    }
    return false;
  };

  // 1. Files that MUST be ignored (secrets, outputs, and canonical private docs)
  const sensitiveFiles = [
    '.env',
    '.env.local',
    '.env.production',
    'id_rsa',
    'server.key',
    'cert.pem',
    'putty.ppk',
    'node_modules/package/index.js',
    '.next/static/bundle.js',
    'dist/main.js',
    'coverage/lcov.info',
    'debug.log',
    'backup.dump',
    'database.sql.gz',
    'terraform.tfstate',
    'kubeconfig',
    'proof/recordings/demo.mp4',
    'docs/spec/sentinelops-project-details.md',
    'docs/research/SentinelOps-Cloud-Free-Tier-and-Proof-Report.md',
    'docs/prompts/SentinelOps-Prompts-Part1-Phases-00-06.md',
    'docs/prompts/SentinelOps-Prompts-Part2-Phases-07-13.md',
    'docs/prompts/SentinelOps-Prompts-Part3-Phases-14-19.md'
  ];

  for (const file of sensitiveFiles) {
    assert.strictEqual(
      isIgnored(file),
      true,
      `Expected ${file} to be ignored by .gitignore rules`
    );
  }

  // 2. Files that MUST remain tracked
  const trackedFiles = [
    '.env.example',
    '.env.local.example',
    '.env.production.example',
    'packages/contracts/package.json',
    'AGENTS.md',
    'STATUS.md',
    'README.md',
    'SECURITY.md',
    'docs/governance/team-agreement.md',
    'docs/governance/repository-governance.md',
    'docs/governance/cloud-eligibility-and-cost-policy.md',
    'docs/governance/secret-management-policy.md',
    'docs/team/phase-00-handoff.md'
  ];

  for (const file of trackedFiles) {
    assert.strictEqual(
      isIgnored(file),
      false,
      `Expected ${file} to remain TRACKED (not ignored)`
    );
  }
});

test('Phase 00 - Suite 2: Contract schemas and Appendix Q.3 data invariants', () => {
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
  assert.ok(fs.existsSync(incidentPath), 'Incident fixture must exist');
  const incident = JSON.parse(fs.readFileSync(incidentPath, 'utf-8'));

  assert.match(incident.incidentNumber, INCIDENT_NUMBER_REGEX, 'incidentNumber must match INC-0001 format');
  assert.match(incident.id, UUID_V4_REGEX, 'id must be a valid UUID v4');
  assert.match(incident.serviceId, UUID_V4_REGEX, 'serviceId must be a valid UUID v4');
  assert.strictEqual(incident.environment, 'production', 'Environment must be lowercase');
  assert.strictEqual(typeof incident.version, 'number', 'version must be a number');
  assert.strictEqual(incident.version >= 1, true, 'version must start at >= 1');
  assert.strictEqual(incident.isFixture, true, 'isFixture must be true for test fixtures');
  assert.match(incident.detectedAt, ISO_8601_UTC_REGEX, 'detectedAt must be ISO-8601 UTC');
  assert.match(incident.updatedAt, ISO_8601_UTC_REGEX, 'updatedAt must be ISO-8601 UTC');
  assert.ok(Array.isArray(incident.evidenceIds), 'evidenceIds must be an array');
  for (const evId of incident.evidenceIds) {
    assert.match(evId, UUID_V4_REGEX, 'Each evidenceId must be a valid UUID v4');
  }

  // Check 409 Conflict error fixture
  const conflictErrorPath = path.join(ROOT_DIR, 'packages/contracts/fixtures/api-error-409.fixture.json');
  assert.ok(fs.existsSync(conflictErrorPath), '409 error fixture must exist');
  const conflict = JSON.parse(fs.readFileSync(conflictErrorPath, 'utf-8'));
  assert.strictEqual(conflict.statusCode, 409);
  assert.strictEqual(conflict.code, 'VERSION_CONFLICT');
  assert.match(conflict.correlationId, UUID_V4_REGEX, 'correlationId must be a UUID v4');
  assert.match(conflict.timestamp, ISO_8601_UTC_REGEX, 'Error timestamp must be ISO-8601 UTC');

  // Check 404 Not Found error fixture
  const notFoundErrorPath = path.join(ROOT_DIR, 'packages/contracts/fixtures/api-error-404.fixture.json');
  assert.ok(fs.existsSync(notFoundErrorPath), '404 error fixture must exist');
  const notFound = JSON.parse(fs.readFileSync(notFoundErrorPath, 'utf-8'));
  assert.strictEqual(notFound.statusCode, 404);
  assert.strictEqual(notFound.code, 'RESOURCE_NOT_FOUND');
  assert.match(notFound.correlationId, UUID_V4_REGEX, 'correlationId must be a UUID v4');
  assert.match(notFound.timestamp, ISO_8601_UTC_REGEX, 'Error timestamp must be ISO-8601 UTC');

  // Check scenarios list fixture
  const scenariosPath = path.join(ROOT_DIR, 'packages/contracts/fixtures/scenario-list.fixture.json');
  assert.ok(fs.existsSync(scenariosPath), 'Scenario list fixture must exist');
  const scenarios = JSON.parse(fs.readFileSync(scenariosPath, 'utf-8'));
  assert.ok(Array.isArray(scenarios), 'Scenarios must be an array');
  assert.strictEqual(scenarios.length, 3, 'Scenarios catalog must contain 3 initial scenarios');
  for (const sc of scenarios) {
    assert.ok(sc.id && typeof sc.id === 'string');
    assert.ok(sc.title && typeof sc.title === 'string');
    assert.strictEqual(sc.isSimulatedOnly, true, 'All demo scenarios must be simulated only');
  }

  // Appendix Q.3 Invariant Negative Cases
  assert.strictEqual(INCIDENT_NUMBER_REGEX.test('INC-1'), false, 'Negative: INC-1 must fail incident regex');
  assert.strictEqual(INCIDENT_NUMBER_REGEX.test('inc-0001'), false, 'Negative: lowercase inc-0001 must fail');
  assert.strictEqual(INCIDENT_NUMBER_REGEX.test('INC-00001'), false, 'Negative: INC-00001 (5 digits) must fail');
  assert.strictEqual(INCIDENT_NUMBER_REGEX.test('ALERT-0001'), false, 'Negative: ALERT-0001 must fail');

  assert.strictEqual(UUID_V4_REGEX.test('invalid-uuid-string'), false, 'Negative: invalid string must fail UUID v4');
  assert.strictEqual(
    UUID_V4_REGEX.test('a8098c1a-f86e-11da-bd1a-00112444be1e'),
    false,
    'Negative: UUID v1 must fail UUID v4 regex'
  );

  assert.strictEqual(ISO_8601_UTC_REGEX.test('2026-10-28 12:00:00'), false, 'Negative: non-ISO string must fail');
  assert.strictEqual(
    ISO_8601_UTC_REGEX.test('2026-10-28T12:00:00+05:30'),
    false,
    'Negative: non-UTC timezone offset must fail (must end in Z)'
  );
});

test('Phase 00 - Suite 3: Zero-Secrets and Security Leak Scan', () => {
  const filesToCheck = [
    '.gitignore',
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
    'docs/team/phase-00-handoff.md',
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

test('Phase 00 - Suite 4: Native TypeScript Contract Loading & Exports', async () => {
  // Verifies that Node 24 native TypeScript type stripping successfully loads the contracts entrypoint
  const indexPath = path.join(ROOT_DIR, 'packages/contracts/src/index.ts');
  assert.ok(fs.existsSync(indexPath), 'Contracts index.ts must exist');

  const contractsModule = await import(pathToFileURL(indexPath).href);
  assert.ok(contractsModule.INCIDENT_NUMBER_REGEX instanceof RegExp, 'INCIDENT_NUMBER_REGEX must be exported');
  assert.ok(contractsModule.UUID_V4_REGEX instanceof RegExp, 'UUID_V4_REGEX must be exported');
  assert.ok(contractsModule.ISO_8601_UTC_REGEX instanceof RegExp, 'ISO_8601_UTC_REGEX must be exported');
});

test('Phase 00 - Suite 5: Canonical Reference Documents Local Availability & Privacy', () => {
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

  for (const relPath of canonicalFiles) {
    const fullPath = path.join(ROOT_DIR, relPath);
    assert.ok(
      fs.existsSync(fullPath),
      `Canonical reference document ${relPath} must exist locally for Antigravity access`
    );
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
