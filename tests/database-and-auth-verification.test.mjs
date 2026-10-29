import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve('.');

describe('Suite 1: Full Database Schema, Invariants, and Indexes', async () => {
  const dbDir = path.join(REPO_ROOT, 'database');
  const migrationsDir = path.join(dbDir, 'migrations');

  it('all required migration files must exist', () => {
    const expectedMigrations = [
      '001_initial_schema.sql',
      '002_core_domain_tables.sql',
      '003_rls_policies.sql',
      '004_supabase_auth_integration.sql',
    ];
    for (const file of expectedMigrations) {
      assert.ok(fs.existsSync(path.join(migrationsDir, file)), `Migration file ${file} must exist`);
    }
  });

  it('validateAllMigrations must pass across all migration files', async () => {
    const migrateMod = await import(pathToFileURL(path.join(dbDir, 'src', 'migrate.ts')).href);
    const migrations = migrateMod.loadMigrations(migrationsDir);
    assert.strictEqual(migrations.length >= 4, true, 'At least 4 migration files must be loaded');

    const validation = migrateMod.validateAllMigrations(migrations);
    assert.strictEqual(validation.valid, true, `Validation failed: ${validation.errors.join(', ')}`);
  });

  it('all Spec §8.1 and Appendix O.3 domain tables must be defined', () => {
    const sql = fs.readFileSync(path.join(migrationsDir, '002_core_domain_tables.sql'), 'utf-8');
    const domainTables = [
      'profiles',
      'organizations',
      'service_dependencies',
      'incident_events',
      'alerts',
      'deployments',
      'investigations',
      'evidence_items',
      'hypotheses',
      'hypothesis_evidence',
      'runbooks',
      'runbook_versions',
      'remediation_proposals',
      'approvals',
      'action_executions',
      'verification_results',
      'audit_events',
      'agent_identities',
      'agent_capabilities',
      'agent_runs',
      'agent_run_steps',
    ];

    for (const table of domainTables) {
      assert.ok(sql.includes(`CREATE TABLE IF NOT EXISTS ${table}`), `Domain table ${table} must be defined`);
    }
  });

  it('full-text search tsvector columns and GIN indexes must be defined', () => {
    const sql = fs.readFileSync(path.join(migrationsDir, '002_core_domain_tables.sql'), 'utf-8');
    assert.ok(sql.includes('search_vector TSVECTOR'), 'runbook_versions must have search_vector column');
    assert.ok(sql.includes('ADD COLUMN IF NOT EXISTS search_vector TSVECTOR'), 'incidents must have search_vector column');
    assert.ok(sql.includes('USING GIN(search_vector)'), 'GIN index must be defined on search_vector');
  });

  it('sequential INC-XXXX sequence and optimistic concurrency versioning must be enforced', () => {
    const sqlInitial = fs.readFileSync(path.join(migrationsDir, '001_initial_schema.sql'), 'utf-8');
    const sqlDomain = fs.readFileSync(path.join(migrationsDir, '002_core_domain_tables.sql'), 'utf-8');

    assert.ok(sqlInitial.includes('incident_number_seq'), 'incident_number_seq required');
    assert.ok(sqlInitial.includes('version INTEGER NOT NULL DEFAULT 1'), 'incident version required');
    assert.ok(sqlDomain.includes('version INTEGER NOT NULL DEFAULT 1'), 'remediation_proposals version required');
    assert.ok(sqlInitial.includes('archived_at TIMESTAMPTZ DEFAULT NULL'), 'services/incidents archived_at required');
  });
});

describe('Suite 2: Row-Level Security (RLS) Policies & Isolation Assertions', async () => {
  const rlsSqlPath = path.join(REPO_ROOT, 'database', 'migrations', '003_rls_policies.sql');
  const rlsSql = fs.readFileSync(rlsSqlPath, 'utf-8');

  it('RLS must be enabled on all primary tables with default-deny posture', () => {
    const tables = ['profiles', 'services', 'incidents', 'background_jobs', 'audit_events', 'remediation_proposals'];
    for (const t of tables) {
      assert.ok(rlsSql.includes(`ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;`), `RLS must be enabled on table ${t}`);
    }
  });

  it('authenticated profile access must be strictly scoped to auth.uid()', () => {
    assert.ok(rlsSql.includes('id = auth.uid()'), 'Profile read policy must check id = auth.uid()');
    assert.ok(rlsSql.includes('TO authenticated'), 'Profile read policy must target authenticated role');
  });

  it('public access from anon must be revoked on sensitive tables', () => {
    assert.ok(rlsSql.includes('REVOKE ALL ON audit_events FROM anon;'), 'audit_events must be revoked from anon');
    assert.ok(rlsSql.includes('REVOKE ALL ON background_jobs FROM anon;'), 'background_jobs must be revoked from anon');
    assert.ok(rlsSql.includes('REVOKE ALL ON idempotency_records FROM anon;'), 'idempotency_records must be revoked from anon');
  });
});

describe('Suite 3: Supabase JWKS Verification & JWT Token Validator', async () => {
  const authServicePath = path.join(REPO_ROOT, 'services', 'api', 'src', 'auth', 'auth.service.ts');
  const authMod = await import(pathToFileURL(authServicePath).href);
  const authService = new authMod.AuthService();

  it('valid signed JWT must successfully verify and extract payload', async () => {
    const token = authService.createTestToken({
      sub: '00000000-0000-0000-0000-000000000002',
      email: 'responder@sentinelops.test',
      aud: 'authenticated',
    });

    const payload = await authService.verifyToken(token);
    assert.strictEqual(payload.sub, '00000000-0000-0000-0000-000000000002');
    assert.strictEqual(payload.email, 'responder@sentinelops.test');
  });

  it('expired token must throw 401 Unauthorized', async () => {
    const expiredToken = authService.createTestToken({
      exp: Math.floor(Date.now() / 1000) - 3600, // 1 hour in the past
    });

    await assert.rejects(async () => {
      await authService.verifyToken(expiredToken);
    }, (err) => {
      assert.strictEqual(err.status, 401);
      assert.ok(err.detail.includes('Token expired'));
      return true;
    });
  });

  it('token with wrong audience must throw 401 Unauthorized', async () => {
    const wrongAudienceToken = authService.createTestToken({
      aud: 'wrong-audience',
    });

    await assert.rejects(async () => {
      await authService.verifyToken(wrongAudienceToken, { expectedAudience: 'authenticated' });
    }, (err) => {
      assert.strictEqual(err.status, 401);
      assert.ok(err.detail.includes('Invalid audience'));
      return true;
    });
  });

  it('tampered token signature must throw 401 Unauthorized', async () => {
    const validToken = authService.createTestToken({});
    const tamperedToken = validToken.slice(0, -6) + 'tamper';

    await assert.rejects(async () => {
      await authService.verifyToken(tamperedToken);
    }, (err) => {
      assert.strictEqual(err.status, 401);
      assert.ok(err.detail.includes('signature validation failed'));
      return true;
    });
  });

  it('authoritative identity must resolve role from profile store, ignoring client claims', async () => {
    const identity = await authService.resolveUserIdentity('00000000-0000-0000-0000-000000000002');
    assert.strictEqual(identity.role, 'responder');
    assert.strictEqual(identity.email, 'responder@sentinelops.test');
    assert.ok(identity.permissions.includes('remediation:approve'));
  });
});

describe('Suite 4: Permission Matrix & PermissionsGuard Deny-by-Default', async () => {
  const permMod = await import(pathToFileURL(path.join(REPO_ROOT, 'packages', 'contracts', 'src', 'permissions.ts')).href);
  const authzServicePath = path.join(REPO_ROOT, 'services', 'api', 'src', 'auth', 'authorization.service.ts');
  const authzMod = await import(pathToFileURL(authzServicePath).href);
  const authzService = new authzMod.AuthorizationService();

  const guardPath = path.join(REPO_ROOT, 'services', 'api', 'src', 'auth', 'permissions.guard.ts');
  const guardMod = await import(pathToFileURL(guardPath).href);

  it('Viewer role permissions must satisfy read-only invariant', () => {
    const viewerPerms = permMod.getPermissionsForRole('viewer');
    assert.ok(viewerPerms.includes('incident:read'));
    assert.ok(viewerPerms.includes('telemetry:query'));
    assert.ok(!viewerPerms.includes('incident:create'));
    assert.ok(!viewerPerms.includes('remediation:approve'));
    assert.ok(!viewerPerms.includes('user:manage_roles'));
  });

  it('Responder role permissions must include operational remediation', () => {
    const responderPerms = permMod.getPermissionsForRole('responder');
    assert.ok(responderPerms.includes('incident:create'));
    assert.ok(responderPerms.includes('incident:update'));
    assert.ok(responderPerms.includes('remediation:propose'));
    assert.ok(responderPerms.includes('remediation:approve'));
    assert.ok(!responderPerms.includes('user:manage_roles'));
  });

  it('Admin role permissions must include system and role management', () => {
    const adminPerms = permMod.getPermissionsForRole('admin');
    assert.ok(adminPerms.includes('user:manage_roles'));
    assert.ok(adminPerms.includes('demo:reset'));
    assert.ok(adminPerms.includes('settings:write'));
    assert.ok(adminPerms.includes('service:write'));
  });

  it('PermissionsGuard must reject unauthorized action and record authz.denied event', async () => {
    const guard = new guardMod.PermissionsGuard('remediation:approve');
    const viewerUser = {
      id: '00000000-0000-0000-0000-000000000001',
      email: 'viewer@sentinelops.test',
      role: 'viewer',
      permissions: permMod.getPermissionsForRole('viewer'),
    };

    await assert.rejects(async () => {
      await guard.canActivate(viewerUser, { type: 'remediation', id: 'rem-1' });
    }, (err) => {
      assert.strictEqual(err.status, 403);
      assert.ok(err.detail.includes("Role 'viewer' lacks required permission"));
      return true;
    });

    // Check that audit log recorded the denied event
    const auditServiceMod = await import(pathToFileURL(path.join(REPO_ROOT, 'services', 'api', 'src', 'audit', 'audit.service.ts')).href);
    const logs = await auditServiceMod.auditServiceInstance.getAuditLogs();
    const deniedLog = logs.find((l) => l.action === 'authz.denied');
    assert.ok(deniedLog, 'authz.denied audit log must be recorded on permission denial');
    assert.strictEqual(deniedLog.actorRole, 'viewer');
  });

  it('PermissionsGuard must allow authorized role through', async () => {
    const guard = new guardMod.PermissionsGuard('remediation:approve');
    const responderUser = {
      id: '00000000-0000-0000-0000-000000000002',
      email: 'responder@sentinelops.test',
      role: 'responder',
      permissions: permMod.getPermissionsForRole('responder'),
    };

    const allowed = await guard.canActivate(responderUser);
    assert.strictEqual(allowed, true);
  });
});

describe('Suite 5: Append-Only Audit Log Invariants & Metadata Redaction', async () => {
  const auditServiceMod = await import(pathToFileURL(path.join(REPO_ROOT, 'services', 'api', 'src', 'audit', 'audit.service.ts')).href);
  const sql = fs.readFileSync(path.join(REPO_ROOT, 'database', 'migrations', '002_core_domain_tables.sql'), 'utf-8');

  it('database migration must define append-only immutability trigger on audit_events', () => {
    assert.ok(sql.includes('protect_audit_events_immutability'), 'immutability trigger function must exist');
    assert.ok(sql.includes('BEFORE UPDATE OR DELETE ON audit_events'), 'trigger must intercept UPDATE and DELETE');
    assert.ok(sql.includes('Audit events table is strictly append-only'), 'trigger must reject mutations');
  });

  it('redactAuditMetadata must scrub passwords, tokens, API keys and secrets', () => {
    const sensitiveData = {
      incidentNumber: 'INC-0001',
      userToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      adminPassword: 'super-secret-password-123',
      apiKey: 'sk_live_123456789',
      authorization: 'Bearer secret-bearer-token',
      nested: {
        privateKey: 'MIICXAIBAAKCAQEA...',
        publicName: 'checkout-service',
      },
    };

    const redacted = auditServiceMod.redactAuditMetadata(sensitiveData);
    assert.strictEqual(redacted.incidentNumber, 'INC-0001');
    assert.strictEqual(redacted.userToken, '[REDACTED]');
    assert.strictEqual(redacted.adminPassword, '[REDACTED]');
    assert.strictEqual(redacted.apiKey, '[REDACTED]');
    assert.strictEqual(redacted.authorization, '[REDACTED]');
    assert.strictEqual(redacted.nested.privateKey, '[REDACTED]');
    assert.strictEqual(redacted.nested.publicName, 'checkout-service');
  });
});

describe('Suite 6: Durable Job Queue Transactional Semantics & Disaster Restore', async () => {
  const dbDir = path.join(REPO_ROOT, 'database');
  const seedMod = await import(pathToFileURL(path.join(dbDir, 'seeds', 'seed.ts')).href);

  it('database seeds must include initial seed fixtures for 3 users and demo services', () => {
    const seedSql = fs.readFileSync(path.join(dbDir, 'seeds', '001_initial_seeds.sql'), 'utf-8');
    assert.ok(seedSql.includes('viewer@sentinelops.test'));
    assert.ok(seedSql.includes('responder@sentinelops.test'));
    assert.ok(seedSql.includes('admin@sentinelops.test'));
    assert.ok(seedSql.includes('checkout'));
    assert.ok(seedSql.includes('inventory'));
    assert.ok(seedSql.includes('notifications'));
  });

  it('database seeding safety guard must reject unallowed target hosts', () => {
    const forbiddenTarget = { host: 'production-db.customer.com' };
    const allowed = seedMod.checkTargetAllowed(forbiddenTarget, 'staging,local');
    assert.strictEqual(allowed, false, 'Unapproved target host must be rejected');

    const localTarget = { host: 'localhost' };
    assert.strictEqual(seedMod.checkTargetAllowed(localTarget), true, 'localhost must be allowed');
  });

  it('database README must document durable queue lease recovery drill', () => {
    const readme = fs.readFileSync(path.join(dbDir, 'README.md'), 'utf-8');
    assert.ok(readme.includes('Durable Queue Disaster Recovery & Restore Drill'));
    assert.ok(readme.includes('pg_restore'));
    assert.ok(readme.includes('FOR UPDATE SKIP LOCKED'));
  });
});

describe('Suite 7: Zero Secrets Scan Across Newly Introduced Files', () => {
  const filesToScan = [
    'database/migrations/002_core_domain_tables.sql',
    'database/migrations/003_rls_policies.sql',
    'database/migrations/004_supabase_auth_integration.sql',
    'database/seeds/001_initial_seeds.sql',
    'database/seeds/seed.ts',
    'services/api/src/auth/auth.service.ts',
    'services/api/src/auth/auth.guard.ts',
    'services/api/src/auth/permissions.guard.ts',
    'services/api/src/auth/authorization.service.ts',
    'services/api/src/auth/auth.controller.ts',
    'docs/data-model.md',
    'docs/authentication.md',
    'docs/security.md',
    'docs/team/database-and-auth-handoff.md',
  ];

  it('no private keys, real credentials, or live passwords in newly created files', () => {
    const forbiddenPatterns = [
      /BEGIN RSA PRIVATE KEY/,
      /BEGIN PRIVATE KEY/,
      /sk_live_[0-9a-zA-Z]{24}/,
      /ghp_[0-9a-zA-Z]{36}/,
      /aws_secret_access_key/i,
    ];

    for (const relPath of filesToScan) {
      const fullPath = path.join(REPO_ROOT, relPath);
      assert.ok(fs.existsSync(fullPath), `File ${relPath} must exist`);
      const content = fs.readFileSync(fullPath, 'utf-8');

      for (const pattern of forbiddenPatterns) {
        assert.ok(!pattern.test(content), `Secret pattern detected in ${relPath}`);
      }
    }
  });
});

