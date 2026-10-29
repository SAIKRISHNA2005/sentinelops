/**
 * SentinelOps Frontend Authentication & RBAC Verification Test Suite
 * Traceability: Spec §24.2, §24.3, Appendix A (RBAC Permission Matrix)
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve('.');

describe('Suite 1: Frontend Authentication State & Context', () => {
  const authContextPath = path.join(REPO_ROOT, 'apps/web/contexts/AuthContext.tsx');

  it('apps/web/contexts/AuthContext.tsx must exist and export required providers and hooks', () => {
    assert.ok(fs.existsSync(authContextPath), 'AuthContext.tsx must exist');
    const content = fs.readFileSync(authContextPath, 'utf-8');
    assert.ok(content.includes('export function AuthProvider'), 'Must export AuthProvider');
    assert.ok(content.includes('export function useAuth'), 'Must export useAuth hook');
    assert.ok(content.includes('export const FIXTURE_PROFILES'), 'Must export FIXTURE_PROFILES');
  });

  it('FIXTURE_PROFILES must contain viewer, responder, and admin personas with valid UUIDs', () => {
    const content = fs.readFileSync(authContextPath, 'utf-8');
    assert.ok(content.includes('viewer@sentinelops.test'), 'Must define viewer fixture email');
    assert.ok(content.includes('responder@sentinelops.test'), 'Must define responder fixture email');
    assert.ok(content.includes('admin@sentinelops.test'), 'Must define admin fixture email');
    assert.ok(content.includes('00000000-0000-0000-0000-000000000001'), 'Must match viewer UUID v4');
    assert.ok(content.includes('00000000-0000-0000-0000-000000000002'), 'Must match responder UUID v4');
    assert.ok(content.includes('00000000-0000-0000-0000-000000000003'), 'Must match admin UUID v4');
  });

  it('Spec Appendix A RBAC permissions evaluate accurately for each client role', async () => {
    const { hasPermission } = await import('../packages/contracts/src/permissions.ts');

    // 1. Viewer Role Boundaries
    assert.strictEqual(hasPermission('viewer', 'incident:read'), true, 'Viewer can read incidents');
    assert.strictEqual(hasPermission('viewer', 'telemetry:query'), true, 'Viewer can query telemetry');
    assert.strictEqual(hasPermission('viewer', 'remediation:approve'), false, 'Viewer cannot approve remediation');
    assert.strictEqual(hasPermission('viewer', 'remediation:execute'), false, 'Viewer cannot execute remediation');
    assert.strictEqual(hasPermission('viewer', 'user:manage_roles'), false, 'Viewer cannot manage roles');

    // 2. Responder Role Boundaries
    assert.strictEqual(hasPermission('responder', 'incident:read'), true, 'Responder can read incidents');
    assert.strictEqual(hasPermission('responder', 'incident:update'), true, 'Responder can update incidents');
    assert.strictEqual(hasPermission('responder', 'remediation:propose'), true, 'Responder can propose remediation');
    assert.strictEqual(hasPermission('responder', 'remediation:approve'), true, 'Responder can approve remediation');
    assert.strictEqual(hasPermission('responder', 'investigation:start'), true, 'Responder can start investigation');
    assert.strictEqual(hasPermission('responder', 'user:manage_roles'), false, 'Responder cannot manage roles');

    // 3. Admin Role Boundaries
    assert.strictEqual(hasPermission('admin', 'incident:read'), true, 'Admin can read incidents');
    assert.strictEqual(hasPermission('admin', 'remediation:approve'), true, 'Admin can approve remediation');
    assert.strictEqual(hasPermission('admin', 'user:manage_roles'), true, 'Admin can manage roles');
    assert.strictEqual(hasPermission('admin', 'settings:write'), true, 'Admin can write settings');
  });
});

describe('Suite 2: Accessible Login Page & Navigation Landmarks', () => {
  const loginPagePath = path.join(REPO_ROOT, 'apps/web/app/login/page.tsx');

  it('apps/web/app/login/page.tsx must exist and export default LoginPage component', () => {
    assert.ok(fs.existsSync(loginPagePath), 'login/page.tsx must exist');
    const content = fs.readFileSync(loginPagePath, 'utf-8');
    assert.ok(content.includes('export default function LoginPage'), 'Must export default LoginPage');
  });

  it('LoginPage must define accessible form controls, inputs, and ARIA landmarks', () => {
    const content = fs.readFileSync(loginPagePath, 'utf-8');
    assert.ok(content.includes('role="form"') || content.includes('<form'), 'Must define form container');
    assert.ok(content.includes('id="email"'), 'Must define email input ID for label binding');
    assert.ok(content.includes('id="password"'), 'Must define password input ID');
    assert.ok(content.includes('htmlFor="email"'), 'Must bind label to email input');
    assert.ok(content.includes('type="email"'), 'Must use type="email"');
    assert.ok(content.includes('type="password"'), 'Must use type="password"');
  });

  it('LoginPage must provide one-click fast demo logins for all three roles', () => {
    const content = fs.readFileSync(loginPagePath, 'utf-8');
    assert.ok(content.includes("handleFastDemoLogin('viewer')"), 'Must provide fast demo login for viewer');
    assert.ok(content.includes("handleFastDemoLogin('responder')"), 'Must provide fast demo login for responder');
    assert.ok(content.includes("handleFastDemoLogin('admin')"), 'Must provide fast demo login for admin');
    assert.ok(content.includes('Public Viewer'), 'Must label Viewer persona');
    assert.ok(content.includes('Incident Responder'), 'Must label Responder persona');
    assert.ok(content.includes('System Administrator'), 'Must label Admin persona');
  });

  it('LoginPage must display truthful synthetic fixture pill and notice', () => {
    const content = fs.readFileSync(loginPagePath, 'utf-8');
    assert.ok(content.includes('FixturePill'), 'Must render FixturePill');
    assert.ok(content.includes('SYNTHETIC AUTH CONSOLE'), 'Must label synthetic auth console');
    assert.ok(content.includes('Profile H'), 'Must reference Profile H mode');
  });
});

describe('Suite 3: Role Switcher & Action Gate Component Integrity', () => {
  const roleSwitcherPath = path.join(REPO_ROOT, 'apps/web/components/auth/RoleSwitcher.tsx');
  const navbarPath = path.join(REPO_ROOT, 'apps/web/components/navigation/Navbar.tsx');
  const actionGatePath = path.join(REPO_ROOT, 'apps/web/components/remediation/ActionGateButton.tsx');

  it('RoleSwitcher component must exist and support dynamic role switching', () => {
    assert.ok(fs.existsSync(roleSwitcherPath), 'RoleSwitcher.tsx must exist');
    const content = fs.readFileSync(roleSwitcherPath, 'utf-8');
    assert.ok(content.includes('export function RoleSwitcher'), 'Must export RoleSwitcher');
    assert.ok(content.includes('role="group"'), 'Must declare role="group" accessibility landmark');
    assert.ok(content.includes('handleSelectRole'), 'Must implement role selection handler');
    assert.ok(content.includes('VIEWER'), 'Must contain VIEWER label');
    assert.ok(content.includes('RESPONDER'), 'Must contain RESPONDER label');
    assert.ok(content.includes('ADMIN'), 'Must contain ADMIN label');
  });

  it('Navbar component must exist and integrate RoleSwitcher, brand, and profile link', () => {
    assert.ok(fs.existsSync(navbarPath), 'Navbar.tsx must exist');
    const content = fs.readFileSync(navbarPath, 'utf-8');
    assert.ok(content.includes('export function Navbar'), 'Must export Navbar');
    assert.ok(content.includes('RoleSwitcher'), 'Must render RoleSwitcher component');
    assert.ok(content.includes('href="/login"'), 'Must link to login page');
    assert.ok(content.includes('ColdStartRadar'), 'Must render ColdStartRadar');
    assert.ok(content.includes('role="banner"'), 'Must define role="banner" landmark');
  });

  it('ActionGateButton must enforce role-based disabling and tooltip disclaimer', () => {
    const content = fs.readFileSync(actionGatePath, 'utf-8');
    assert.ok(content.includes("role === 'viewer'"), 'Must evaluate viewer role check');
    assert.ok(content.includes('disabled={isViewer'), 'Must disable button when viewer');
    assert.ok(content.includes('Public Viewer access is read-only by contract'), 'Must render contract disclaimer tooltip');
    assert.ok(content.includes('useAuth'), 'Must integrate with useAuth context');
  });
});

describe('Suite 4: Zero-Secrets & Repository Hygiene Scan', () => {
  const frontendAuthFiles = [
    'apps/web/contexts/AuthContext.tsx',
    'apps/web/components/auth/RoleSwitcher.tsx',
    'apps/web/components/navigation/Navbar.tsx',
    'apps/web/components/providers/AppProviders.tsx',
    'apps/web/app/login/page.tsx',
  ];

  it('Zero secrets scan: no service role keys, database credentials, or private keys in frontend auth files', () => {
    const forbiddenPatterns = [
      /SUPABASE_SERVICE_ROLE_KEY/i,
      /service_role_key/i,
      /postgres:\/\/.*:.*@/i,
      /-----BEGIN (RSA |EC )?PRIVATE KEY-----/,
      /password\s*=\s*['"][^'"]{8,}['"]/i,
    ];

    for (const relPath of frontendAuthFiles) {
      const fullPath = path.join(REPO_ROOT, relPath);
      assert.ok(fs.existsSync(fullPath), `Target file must exist: ${relPath}`);
      const content = fs.readFileSync(fullPath, 'utf-8');

      for (const pattern of forbiddenPatterns) {
        assert.ok(!pattern.test(content), `Forbidden secret pattern ${pattern} found in ${relPath}`);
      }
    }
  });

  it('Client public environment references must strictly use NEXT_PUBLIC_ prefix', () => {
    for (const relPath of frontendAuthFiles) {
      const fullPath = path.join(REPO_ROOT, relPath);
      const content = fs.readFileSync(fullPath, 'utf-8');
      const envMatches = content.match(/process\.env\.([A-Z0-9_]+)/g) || [];

      for (const match of envMatches) {
        const varName = match.replace('process.env.', '');
        if (varName === 'NODE_ENV') continue;
        assert.ok(
          varName.startsWith('NEXT_PUBLIC_'),
          `Client code in ${relPath} references non-public env var: ${varName}`
        );
      }
    }
  });
});

