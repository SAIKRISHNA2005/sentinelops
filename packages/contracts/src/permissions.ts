/**
 * RBAC & Permissions Matrix Contracts
 * Traceability: Spec Appendix A (Permission Matrix)
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { UserRole } from './audit.ts';

export type PermissionString =
  | 'incident:read'
  | 'incident:create'
  | 'incident:update'
  | 'incident:assign'
  | 'incident:transition'
  | 'incident:resolve'
  | 'incident:reopen'
  | 'incident:comment'
  | 'service:read'
  | 'service:write'
  | 'service:archive'
  | 'telemetry:query'
  | 'investigation:read'
  | 'investigation:start'
  | 'investigation:cancel'
  | 'investigation:retry'
  | 'runbook:read'
  | 'runbook:write'
  | 'remediation:propose'
  | 'remediation:approve'
  | 'remediation:reject'
  | 'remediation:execute'
  | 'verification:run'
  | 'report:read'
  | 'report:edit'
  | 'demo:run_scenario'
  | 'demo:reset'
  | 'settings:read_providers'
  | 'settings:write'
  | 'user:manage_roles'
  | 'audit:read';

export const VIEWER_PERMISSIONS: readonly PermissionString[] = [
  'incident:read',
  'service:read',
  'telemetry:query',
  'investigation:read',
  'runbook:read',
  'report:read',
] as const;

export const RESPONDER_PERMISSIONS: readonly PermissionString[] = [
  ...VIEWER_PERMISSIONS,
  'incident:create',
  'incident:update',
  'incident:assign',
  'incident:transition',
  'incident:resolve',
  'incident:reopen',
  'incident:comment',
  'investigation:start',
  'investigation:cancel',
  'investigation:retry',
  'runbook:write',
  'remediation:propose',
  'remediation:approve',
  'remediation:reject',
  'remediation:execute',
  'verification:run',
  'report:edit',
  'demo:run_scenario',
] as const;

export const ADMIN_PERMISSIONS: readonly PermissionString[] = [
  ...RESPONDER_PERMISSIONS,
  'service:write',
  'service:archive',
  'demo:reset',
  'settings:read_providers',
  'settings:write',
  'user:manage_roles',
  'audit:read',
] as const;

export const ROLE_PERMISSIONS_MAP: Record<UserRole, readonly PermissionString[]> = {
  viewer: VIEWER_PERMISSIONS,
  operator: RESPONDER_PERMISSIONS,
  responder: RESPONDER_PERMISSIONS,
  lead: RESPONDER_PERMISSIONS,
  admin: ADMIN_PERMISSIONS,
};

export function getPermissionsForRole(role: UserRole | string): string[] {
  const normalized = (role || 'viewer').toLowerCase() as UserRole;
  const permissions = ROLE_PERMISSIONS_MAP[normalized] || VIEWER_PERMISSIONS;
  return [...permissions];
}

export function hasPermission(role: UserRole | string, requiredPermission: PermissionString | string): boolean {
  const permissions = getPermissionsForRole(role);
  return permissions.includes(requiredPermission as PermissionString);
}

