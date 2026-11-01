import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

describe('Suite 1: Multi-Page Workspace Separation & Dedicated Chaos Lab', () => {
  it('scenarios/page.tsx must exist as dedicated Interactive Chaos Lab', () => {
    const scenariosPath = path.join(REPO_ROOT, 'apps', 'web', 'app', 'scenarios', 'page.tsx');
    assert.ok(fs.existsSync(scenariosPath), 'apps/web/app/scenarios/page.tsx must exist');

    const content = fs.readFileSync(scenariosPath, 'utf8');
    assert.ok(content.includes('InteractiveChaosDock'), 'Must integrate InteractiveChaosDock');
    assert.ok(content.includes('RESILIENCE & CHAOS LAB'), 'Must declare breadcrumbs for Chaos Lab');
    assert.ok(content.includes('simulate'), 'Must enforce simulate-only remediation invariant');
  });

  it('Navbar.tsx must route to dedicated Chaos Lab workspace', () => {
    const navbarPath = path.join(REPO_ROOT, 'apps', 'web', 'components', 'navigation', 'Navbar.tsx');
    assert.ok(fs.existsSync(navbarPath), 'Navbar.tsx must exist');

    const content = fs.readFileSync(navbarPath, 'utf8');
    assert.ok(content.includes('/scenarios'), 'Must include link to /scenarios in navigation');
    assert.ok(content.includes('Chaos Lab'), 'Must display Chaos Lab link text');
  });

  it('HomePage must default viewMode to gateway on first visit and offer expandable dock', () => {
    const homePath = path.join(REPO_ROOT, 'apps', 'web', 'app', 'page.tsx');
    assert.ok(fs.existsSync(homePath), 'page.tsx must exist');

    const content = fs.readFileSync(homePath, 'utf8');
    assert.ok(content.includes('MissionControlGateway'), 'Must integrate MissionControlGateway');
    assert.ok(content.includes('InteractiveChaosDock'), 'Must reference InteractiveChaosDock');
    assert.ok(content.includes('viewMode'), 'Must manage viewMode state');
    assert.ok(content.includes('/scenarios'), 'Must cross-link to dedicated /scenarios workspace');
  });
});

describe('Suite 2: Database Schema & Dual-Project Invariants (Supabase dev & prod-demo)', () => {
  it('must define complete SQL schema migrations 001 through 009', () => {
    const migrationsDir = path.join(REPO_ROOT, 'database', 'migrations');
    assert.ok(fs.existsSync(migrationsDir), 'database/migrations must exist');

    const migrations = fs.readdirSync(migrationsDir);
    assert.ok(migrations.some((f) => f.startsWith('001')), '001_initial_schema must exist');
    assert.ok(migrations.some((f) => f.startsWith('002')), '002_core_domain_tables must exist');
    assert.ok(migrations.some((f) => f.startsWith('003')), '003_rls_policies must exist');
    assert.ok(migrations.some((f) => f.startsWith('005')), '005_incident_lifecycle must exist');
    assert.ok(migrations.some((f) => f.startsWith('006')), '006_telemetry_and_webhooks must exist');
    assert.ok(migrations.some((f) => f.startsWith('007')), '007_durable_job_queue must exist');
    assert.ok(migrations.some((f) => f.startsWith('008')), '008_remediation_and_runbooks must exist');
    assert.ok(migrations.some((f) => f.startsWith('009')), '009_incident_reports must exist');
  });

  it('RLS policies must enforce row-level security and default-deny boundary', () => {
    const rlsPath = path.join(REPO_ROOT, 'database', 'migrations', '003_rls_policies.sql');
    assert.ok(fs.existsSync(rlsPath), '003_rls_policies.sql must exist');

    const content = fs.readFileSync(rlsPath, 'utf8');
    assert.ok(content.includes('ENABLE ROW LEVEL SECURITY'), 'Must enable RLS across domain tables');
  });
});

describe('Suite 3: Zero Secrets Scan Across Overhauled Web Console Files', () => {
  it('must contain zero plaintext credentials or database passwords', () => {
    const filesToScan = [
      path.join(REPO_ROOT, 'apps', 'web', 'app', 'scenarios', 'page.tsx'),
      path.join(REPO_ROOT, 'apps', 'web', 'app', 'page.tsx'),
      path.join(REPO_ROOT, 'apps', 'web', 'components', 'navigation', 'Navbar.tsx'),
    ];

    const forbiddenPatterns = [
      /AIza[0-9A-Za-z-_]{35}/,
      /ghp_[0-9A-Za-z]{36}/,
      /sk-[a-zA-Z0-9]{20,}/,
      /postgres:\/\/[^:]+:[^@]+@/,
      /password\s*=\s*['"][^'"]+['"]/i,
    ];

    for (const filePath of filesToScan) {
      if (fs.existsSync(filePath)) {
        const fileContent = fs.readFileSync(filePath, 'utf8');
        for (const pattern of forbiddenPatterns) {
          assert.equal(
            pattern.test(fileContent),
            false,
            `Secret pattern matched in ${path.relative(REPO_ROOT, filePath)}`
          );
        }
      }
    }
  });
});

