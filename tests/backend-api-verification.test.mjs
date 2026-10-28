import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve('.');

describe('Suite 1: NestJS Application Modular Architecture & Skeleton', async () => {
  const apiSrcDir = path.join(REPO_ROOT, 'services', 'api', 'src');

  it('services/api package.json and tsconfig.json must exist', () => {
    assert.ok(fs.existsSync(path.join(REPO_ROOT, 'services', 'api', 'package.json')));
    assert.ok(fs.existsSync(path.join(REPO_ROOT, 'services', 'api', 'tsconfig.json')));
  });

  it('main.ts and app.module.ts must exist and export server factory', async () => {
    const mainPath = path.join(apiSrcDir, 'main.ts');
    const appModulePath = path.join(apiSrcDir, 'app.module.ts');
    assert.ok(fs.existsSync(mainPath), 'main.ts must exist');
    assert.ok(fs.existsSync(appModulePath), 'app.module.ts must exist');

    const mainMod = await import(pathToFileURL(mainPath).href);
    assert.strictEqual(typeof mainMod.createApiServer, 'function');
    assert.strictEqual(typeof mainMod.bootstrap, 'function');
  });

  it('all required domain controllers and services must exist', () => {
    const expectedFiles = [
      'health/health.controller.ts',
      'health/health.service.ts',
      'health/health.module.ts',
      'incidents/incidents.controller.ts',
      'incidents/incidents.service.ts',
      'incidents/incidents.repository.ts',
      'incidents/incidents.module.ts',
      'jobs/jobs.controller.ts',
      'jobs/jobs.service.ts',
      'jobs/jobs.module.ts',
      'services-catalog/services.controller.ts',
      'services-catalog/services.service.ts',
      'services-catalog/services.module.ts',
      'audit/audit.controller.ts',
      'audit/audit.service.ts',
      'audit/audit.module.ts',
    ];

    for (const f of expectedFiles) {
      assert.ok(fs.existsSync(path.join(apiSrcDir, f)), `File ${f} must exist`);
    }
  });
});

describe('Suite 2: Database Schema & Migration Tooling', async () => {
  const dbDir = path.join(REPO_ROOT, 'database');
  const migrationFile = path.join(dbDir, 'migrations', '001_initial_schema.sql');

  it('001_initial_schema.sql must exist and pass validation', async () => {
    assert.ok(fs.existsSync(migrationFile), '001_initial_schema.sql must exist');
    const migrateMod = await import(pathToFileURL(path.join(dbDir, 'src', 'migrate.ts')).href);
    const migrations = migrateMod.loadMigrations(path.join(dbDir, 'migrations'));
    assert.ok(migrations.length >= 1, 'At least 1 migration must be loaded');

    const validation = migrateMod.validateMigrationSql(migrations[0].sqlContent);
    assert.strictEqual(validation.valid, true, `Validation failed: ${validation.errors.join(', ')}`);
  });

  it('migration must define required tables, sequences, constraints and soft delete', () => {
    const sql = fs.readFileSync(migrationFile, 'utf-8');
    assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS services'), 'services table required');
    assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS incidents'), 'incidents table required');
    assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS background_jobs'), 'background_jobs table required');
    assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS audit_logs'), 'audit_logs table required');
    assert.ok(sql.includes('incident_number_seq'), 'incident_number_seq required');
    assert.ok(sql.includes('archived_at'), 'archived_at soft-delete required');
    assert.ok(sql.includes('version INTEGER NOT NULL DEFAULT 1'), 'optimistic locking version required');
  });

  it('DatabasePool must parse config and report health', async () => {
    const poolMod = await import(pathToFileURL(path.join(dbDir, 'src', 'pool.ts')).href);
    const pool = new poolMod.DatabasePool();
    const config = pool.getConfig();
    assert.ok(config.host, 'Host must be parsed');
    assert.strictEqual(config.password, '', 'Password must be masked in read configuration');

    const health = await pool.checkHealth();
    assert.ok(['healthy', 'degraded', 'offline'].includes(health.status));
  });
});

describe('Suite 3: RFC 7807 Problem Details & Invariant Error Formatting', async () => {
  const filterPath = path.join(REPO_ROOT, 'services', 'api', 'src', 'common', 'filters', 'problem-details-exception.filter.ts');

  it('problem details helpers must format RFC 7807 responses properly', async () => {
    const filterMod = await import(pathToFileURL(filterPath).href);

    const conflict = filterMod.createConflictError('Version mismatch', '/api/v1/incidents/test');
    assert.strictEqual(conflict.status, 409);
    assert.strictEqual(conflict.type, 'https://sentinelops.dev/errors/conflict');
    assert.strictEqual(conflict.title, 'Conflict');
    const conflictRes = conflict.toResponse();
    assert.strictEqual(conflictRes.status, 409);
    assert.strictEqual(conflictRes.instance, '/api/v1/incidents/test');

    const notFound = filterMod.createNotFoundError('Incident', '123', '/api/v1/incidents/123');
    assert.strictEqual(notFound.status, 404);
    assert.strictEqual(notFound.title, 'Resource Not Found');

    const forbidden = filterMod.createForbiddenError('Viewer restricted', '/api/v1/remediation');
    assert.strictEqual(forbidden.status, 403);
    assert.strictEqual(forbidden.title, 'Forbidden');

    const validation = filterMod.createValidationError([{ name: 'title', reason: 'Cannot be empty' }]);
    assert.strictEqual(validation.status, 422);
    assert.strictEqual(validation.invalidParams?.length, 1);
  });
});

describe('Suite 4: Incidents Domain Logic & Optimistic Concurrency Invariant', async () => {
  const servicePath = path.join(REPO_ROOT, 'services', 'api', 'src', 'incidents', 'incidents.service.ts');

  it('IncidentsService must retrieve incidents and single incident fixture', async () => {
    const serviceMod = await import(pathToFileURL(servicePath).href);
    const service = new serviceMod.IncidentsService();

    const list = await service.getIncidents();
    assert.ok(Array.isArray(list) && list.length >= 1, 'Must return seeded fixture');
    assert.strictEqual(list[0].incidentNumber, 'INC-0001');

    const single = await service.getIncidentById(list[0].id);
    assert.strictEqual(single.id, list[0].id);
    assert.strictEqual(single.version, 1);
    assert.strictEqual(single.isFixture, true);
  });

  it('IncidentsService optimistic locking: matching version increments version to 2', async () => {
    const serviceMod = await import(pathToFileURL(servicePath).href);
    const service = new serviceMod.IncidentsService();
    const list = await service.getIncidents();
    const target = list[0];

    const updated = await service.updateIncident(target.id, {
      title: 'Updated Incident Title',
      version: 1, // matching current version
    });

    assert.strictEqual(updated.title, 'Updated Incident Title');
    assert.strictEqual(updated.version, 2, 'Version must increment to 2');
  });

  it('IncidentsService optimistic locking negative case: stale version throws 409 Conflict', async () => {
    const serviceMod = await import(pathToFileURL(servicePath).href);
    const service = new serviceMod.IncidentsService();
    const list = await service.getIncidents();
    const target = list[0];

    try {
      await service.updateIncident(target.id, {
        title: 'Stale Update Attempt',
        version: 999, // mismatched version
      });
      assert.fail('Expected optimistic concurrency error');
    } catch (err) {
      assert.strictEqual(err.status, 409, 'Error status must be 409');
      assert.strictEqual(err.title, 'Conflict');
    }
  });

  it('IncidentsService soft delete: archives incident and excludes from active list', async () => {
    const serviceMod = await import(pathToFileURL(servicePath).href);
    const service = new serviceMod.IncidentsService();
    const list = await service.getIncidents();
    const targetId = list[0].id;

    const result = await service.archiveIncident(targetId);
    assert.strictEqual(result.success, true);

    const remaining = await service.getIncidents();
    assert.strictEqual(remaining.find((inc) => inc.id === targetId), undefined, 'Archived incident must not appear in active query');
  });
});

describe('Suite 5: RBAC Role Protection & Security Negative Paths', async () => {
  const guardPath = path.join(REPO_ROOT, 'services', 'api', 'src', 'common', 'guards', 'roles.guard.ts');

  it('RolesGuard must block viewer role from operator-restricted actions with 403 Forbidden', async () => {
    const guardMod = await import(pathToFileURL(guardPath).href);
    const guard = new guardMod.RolesGuard(['admin', 'operator']);

    try {
      guard.canActivate('viewer');
      assert.fail('Expected viewer role to be rejected');
    } catch (err) {
      assert.strictEqual(err.status, 403);
      assert.strictEqual(err.title, 'Forbidden');
    }

    assert.strictEqual(guard.canActivate('operator'), true);
    assert.strictEqual(guard.canActivate('admin'), true);
  });

  it('zero secrets check across all newly introduced backend service files', () => {
    const filesToAudit = [
      path.join(REPO_ROOT, 'database', 'migrations', '001_initial_schema.sql'),
      path.join(REPO_ROOT, 'database', 'src', 'pool.ts'),
      path.join(REPO_ROOT, 'database', 'src', 'migrate.ts'),
      path.join(REPO_ROOT, 'services', 'api', 'src', 'main.ts'),
      path.join(REPO_ROOT, 'services', 'api', 'src', 'common', 'filters', 'problem-details-exception.filter.ts'),
      path.join(REPO_ROOT, 'services', 'api', 'src', 'incidents', 'incidents.service.ts'),
      path.join(REPO_ROOT, 'services', 'api', 'src', 'jobs', 'jobs.service.ts'),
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
});

