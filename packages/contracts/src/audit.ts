/**
 * Audit Trail & Security Event Contracts
 * Traceability: Spec §28.3, ADR-001, ADR-006, Appendix G, Appendix Q.3
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

export type AuditAction =
  | 'remediation.approve'
  | 'remediation.simulate'
  | 'remediation.reject'
  | 'incident.create'
  | 'incident.update'
  | 'incident.resolve'
  | 'job.enqueue'
  | 'job.cancel'
  | 'auth.login_succeeded'
  | 'auth.login_failed'
  | 'auth.logout'
  | 'authz.denied'
  | 'user.role_changed';

export type UserRole = 'admin' | 'operator' | 'responder' | 'lead' | 'viewer';

export interface AuditEvent {
  id: string; // UUID v4
  action: AuditAction;
  actorId: string;
  actorRole: UserRole;
  resourceType: 'incident' | 'remediation' | 'job' | 'service' | 'user' | 'system';
  resourceId: string;
  timestamp: string; // ISO-8601 UTC
  details: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  isFixture: boolean; // Truthful fixture flag
}

export interface CreateAuditEventDto {
  action: AuditAction;
  actorId: string;
  actorRole: UserRole;
  resourceType: 'incident' | 'remediation' | 'job' | 'service' | 'user' | 'system';
  resourceId: string;
  details: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  isFixture?: boolean;
}
