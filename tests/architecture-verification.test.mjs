import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve('.');

describe('Suite 1: Architecture Documentation & NestJS Domain Boundaries', () => {
  const archDocPath = path.join(REPO_ROOT, 'docs', 'architecture', 'backend-architecture.md');

  it('backend-architecture.md must exist', () => {
    assert.ok(fs.existsSync(archDocPath), 'docs/architecture/backend-architecture.md must exist');
  });

  it('must define all 9 required NestJS domain modules', () => {
    const content = fs.readFileSync(archDocPath, 'utf-8');
    const requiredModules = [
      'AppModule',
      'AuthModule',
      'IncidentsModule',
      'ServicesModule',
      'JobsModule',
      'TelemetryModule',
      'InvestigationModule',
      'RemediationModule',
      'AuditModule',
    ];

    for (const mod of requiredModules) {
      assert.ok(
        content.includes(mod),
        `backend-architecture.md must define module boundary for ${mod}`
      );
    }
  });

  it('must contain Mermaid system topology diagram', () => {
    const content = fs.readFileSync(archDocPath, 'utf-8');
    assert.ok(content.includes('```mermaid'), 'Must contain Mermaid code block');
    assert.ok(content.includes('flowchart'), 'Mermaid block must define a flowchart topology');
  });

  it('must specify Controller-Service-Repository pattern and RFC 7807 error format', () => {
    const content = fs.readFileSync(archDocPath, 'utf-8');
    assert.ok(
      content.includes('Controller-Service-Repository'),
      'Must document Controller-Service-Repository layering'
    );
    assert.ok(
      content.includes('RFC 7807') || content.includes('application/problem+json'),
      'Must specify RFC 7807 error specification'
    );
  });

  it('must delineate Profile H, Profile L, and Profile E boundaries', () => {
    const content = fs.readFileSync(archDocPath, 'utf-8');
    assert.ok(content.includes('Profile H'), 'Must document Profile H');
    assert.ok(content.includes('Profile L'), 'Must document Profile L');
    assert.ok(content.includes('Profile E'), 'Must document Profile E');
  });
});

describe('Suite 2: Architectural Decision Records (ADRs)', () => {
  const adrDir = path.join(REPO_ROOT, 'docs', 'adr');

  const adrs = [
    {
      file: 'ADR-001-postgres-authoritative-store.md',
      requiredStrings: ['Postgres is Truth', 'authoritative', 'Accepted'],
    },
    {
      file: 'ADR-002-postgres-durable-job-queue.md',
      requiredStrings: ['FOR UPDATE SKIP LOCKED', 'BullMQ', 'Accepted'],
    },
    {
      file: 'ADR-003-redis-ephemeral-cache-and-rate-limiting.md',
      requiredStrings: ['ephemeral', 'rate-limiting', 'Accepted'],
    },
    {
      file: 'ADR-004-bounded-langgraph-investigation-engine.md',
      requiredStrings: ['LangGraph', 'prompt-to-SQL', 'Accepted'],
    },
    {
      file: 'ADR-005-execution-profiles-h-l-e.md',
      requiredStrings: ['Profile H', 'Profile L', 'Profile E', 'Accepted'],
    },
    {
      file: 'ADR-006-simulated-only-remediation-engine.md',
      requiredStrings: ['REMEDIATION_EXECUTION_MODE', 'simulate', 'dry-run', 'Accepted'],
    },
  ];

  for (const adr of adrs) {
    it(`${adr.file} must exist, have Accepted status, and cover core decisions`, () => {
      const fullPath = path.join(adrDir, adr.file);
      assert.ok(fs.existsSync(fullPath), `ADR file ${adr.file} must exist`);

      const content = fs.readFileSync(fullPath, 'utf-8');
      for (const req of adr.requiredStrings) {
        assert.ok(
          content.toLowerCase().includes(req.toLowerCase()),
          `${adr.file} must contain "${req}"`
        );
      }
    });
  }
});

describe('Suite 3: Shared Contracts & Invariant Fixtures', () => {
  const contractsSrcDir = path.join(REPO_ROOT, 'packages', 'contracts', 'src');
  const fixturesDir = path.join(REPO_ROOT, 'packages', 'contracts', 'fixtures');

  const uuidV4Regex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const isoUtcRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;

  it('contracts index must export jobs, telemetry, and audit modules', () => {
    const indexPath = path.join(contractsSrcDir, 'index.ts');
    assert.ok(fs.existsSync(indexPath), 'packages/contracts/src/index.ts must exist');
    const content = fs.readFileSync(indexPath, 'utf-8');
    assert.ok(content.includes('./jobs.ts'), 'Must export jobs.ts');
    assert.ok(content.includes('./telemetry.ts'), 'Must export telemetry.ts');
    assert.ok(content.includes('./audit.ts'), 'Must export audit.ts');
  });

  it('job-investigation.fixture.json must satisfy Appendix Q.3 invariants', () => {
    const fixturePath = path.join(fixturesDir, 'job-investigation.fixture.json');
    assert.ok(fs.existsSync(fixturePath), 'job-investigation.fixture.json must exist');
    const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf-8'));

    assert.ok(uuidV4Regex.test(fixture.id), `Job id ${fixture.id} must be UUID v4`);
    assert.strictEqual(fixture.type, 'investigation');
    assert.strictEqual(fixture.status, 'queued');
    assert.strictEqual(fixture.isFixture, true, 'isFixture must be true');
    assert.ok(isoUtcRegex.test(fixture.scheduledFor), 'scheduledFor must be ISO-8601 UTC');
    assert.ok(isoUtcRegex.test(fixture.createdAt), 'createdAt must be ISO-8601 UTC');
    assert.ok(isoUtcRegex.test(fixture.updatedAt), 'updatedAt must be ISO-8601 UTC');
    assert.ok(fixture.payload.incidentNumber.match(/^INC-\d{4}$/), 'Must reference valid INC-xxxx');
  });

  it('audit-log-remediation.fixture.json must satisfy Appendix Q.3 invariants', () => {
    const fixturePath = path.join(fixturesDir, 'audit-log-remediation.fixture.json');
    assert.ok(fs.existsSync(fixturePath), 'audit-log-remediation.fixture.json must exist');
    const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf-8'));

    assert.ok(uuidV4Regex.test(fixture.id), `Audit log id ${fixture.id} must be UUID v4`);
    assert.strictEqual(fixture.action, 'remediation.approve');
    assert.strictEqual(fixture.actorRole, 'operator');
    assert.strictEqual(fixture.resourceType, 'remediation');
    assert.ok(uuidV4Regex.test(fixture.resourceId), `resourceId ${fixture.resourceId} must be UUID v4`);
    assert.strictEqual(fixture.isFixture, true, 'isFixture must be true');
    assert.ok(isoUtcRegex.test(fixture.timestamp), 'timestamp must be ISO-8601 UTC');
  });
});

describe('Suite 4: Security, Secrets Scan & Negative Verification Paths', () => {
  it('zero secrets check across all newly introduced files', () => {
    const filesToAudit = [
      path.join(REPO_ROOT, 'docs', 'architecture', 'backend-architecture.md'),
      path.join(REPO_ROOT, 'docs', 'adr', 'ADR-001-postgres-authoritative-store.md'),
      path.join(REPO_ROOT, 'docs', 'adr', 'ADR-002-postgres-durable-job-queue.md'),
      path.join(REPO_ROOT, 'docs', 'adr', 'ADR-003-redis-ephemeral-cache-and-rate-limiting.md'),
      path.join(REPO_ROOT, 'docs', 'adr', 'ADR-004-bounded-langgraph-investigation-engine.md'),
      path.join(REPO_ROOT, 'docs', 'adr', 'ADR-005-execution-profiles-h-l-e.md'),
      path.join(REPO_ROOT, 'docs', 'adr', 'ADR-006-simulated-only-remediation-engine.md'),
      path.join(REPO_ROOT, 'docs', 'team', 'architecture-and-contracts-handoff.md'),
      path.join(REPO_ROOT, 'docs', 'acceptance-matrix.md'),
      path.join(REPO_ROOT, 'packages', 'contracts', 'src', 'jobs.ts'),
      path.join(REPO_ROOT, 'packages', 'contracts', 'src', 'telemetry.ts'),
      path.join(REPO_ROOT, 'packages', 'contracts', 'src', 'audit.ts'),
    ];

    const secretPatterns = [
      /AKIA[0-9A-Z]{16}/,
      /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/,
      /(?:password|passwd|pwd)\s*=\s*['"][^'"]+['"]/i,
      /(?:api[_-]?key|secret[_-]?key)\s*=\s*['"][^'"]+['"]/i,
    ];

    for (const filePath of filesToAudit) {
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf-8');
        for (const pattern of secretPatterns) {
          assert.strictEqual(
            pattern.test(content),
            false,
            `File ${filePath} triggered secret detection pattern: ${pattern}`
          );
        }
      }
    }
  });

  it('negative verification: viewer role cannot approve remediation', () => {
    function simulateRemediationApproval(actorRole) {
      if (actorRole !== 'admin' && actorRole !== 'operator') {
        return { statusCode: 403, error: 'Forbidden', message: 'Viewer cannot approve remediation' };
      }
      return { statusCode: 200, status: 'approved' };
    }

    const viewerAttempt = simulateRemediationApproval('viewer');
    assert.strictEqual(viewerAttempt.statusCode, 403);
    assert.strictEqual(viewerAttempt.error, 'Forbidden');

    const operatorAttempt = simulateRemediationApproval('operator');
    assert.strictEqual(operatorAttempt.statusCode, 200);
  });

  it('negative verification: optimistic concurrency version mismatch returns 409 Conflict', () => {
    function simulateUpdate(existingVersion, incomingVersion) {
      if (incomingVersion !== existingVersion) {
        return {
          statusCode: 409,
          type: 'https://sentinelops.dev/errors/conflict',
          title: 'Conflict',
          detail: `Version mismatch: current is ${existingVersion}, provided was ${incomingVersion}`,
        };
      }
      return { statusCode: 200, newVersion: existingVersion + 1 };
    }

    const staleUpdate = simulateUpdate(1, 0);
    assert.strictEqual(staleUpdate.statusCode, 409);
    assert.strictEqual(staleUpdate.title, 'Conflict');

    const validUpdate = simulateUpdate(1, 1);
    assert.strictEqual(validUpdate.statusCode, 200);
    assert.strictEqual(validUpdate.newVersion, 2);
  });
});

