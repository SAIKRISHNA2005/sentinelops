/**
 * Security Audit Log Service
 * Traceability: Spec §28.3, ADR-001, ADR-006, Appendix G, Appendix Q.3
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { AuditEvent, CreateAuditEventDto, UserRole } from '../contracts.ts';

const SENSITIVE_KEY_PATTERNS = [/token/i, /password/i, /secret/i, /authorization/i, /cookie/i, /api[-_]?key/i, /private/i];

export function redactAuditMetadata(details: Record<string, unknown>): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(details)) {
    const isSensitive = SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(key));
    if (isSensitive) {
      sanitized[key] = '[REDACTED]';
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      sanitized[key] = redactAuditMetadata(value as Record<string, unknown>);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

export class AuditService {
  private auditLogs: AuditEvent[] = [
    {
      id: 'f8c0d2e3-4a5b-4d6f-9c7b-8e9f0a1b2c3d',
      action: 'remediation.approve',
      actorId: 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f',
      actorRole: 'operator',
      resourceType: 'remediation',
      resourceId: 'c9d1e2f3-5a6b-4c7d-8e9f-0a1b2c3d4e5f',
      timestamp: '2026-10-28T12:08:45.000Z',
      details: {
        incidentNumber: 'INC-0001',
        targetService: 'checkout-service',
        targetCommit: '9f8e7d6',
        simulationPassed: true,
      },
      ipAddress: '192.168.1.50',
      userAgent: 'SentinelOps-Console/1.0',
      isFixture: true,
    },
  ];

  public async getAuditLogs(): Promise<AuditEvent[]> {
    return [...this.auditLogs];
  }

  public async recordEvent(dto: CreateAuditEventDto): Promise<AuditEvent> {
    const crypto = await import('node:crypto');
    const sanitizedDetails = redactAuditMetadata(dto.details);

    const newLog: AuditEvent = {
      id: crypto.randomUUID(),
      action: dto.action,
      actorId: dto.actorId,
      actorRole: dto.actorRole,
      resourceType: dto.resourceType,
      resourceId: dto.resourceId,
      timestamp: new Date().toISOString(),
      details: sanitizedDetails,
      ipAddress: dto.ipAddress,
      userAgent: dto.userAgent,
      isFixture: dto.isFixture ?? true,
    };

    this.auditLogs.unshift(newLog);
    return newLog;
  }

  public async recordAuditEvent(params: {
    eventType?: string;
    action?: any;
    actorId?: string;
    actorRole?: any;
    targetEntity?: any;
    resourceType?: any;
    targetId?: string;
    resourceId?: string;
    details?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
    isFixture?: boolean;
    [key: string]: unknown;
  }): Promise<AuditEvent> {
    return this.recordEvent({
      action: (params.action || params.eventType || 'incident.update') as any,
      actorId: params.actorId || 'system',
      actorRole: (params.actorRole || 'responder') as any,
      resourceType: (params.resourceType || params.targetEntity || 'incident') as any,
      resourceId: params.resourceId || params.targetId || 'unknown',
      details: params.details || params.metadata || {},
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      isFixture: params.isFixture ?? true,
    });
  }

  public async record(event: any): Promise<AuditEvent> {
    return this.recordAuditEvent(event);
  }

  public async recordAuthzDenied(params: {
    actorId: string;
    actorRole: UserRole;
    resourceType: 'incident' | 'remediation' | 'job' | 'service' | 'user' | 'system';
    resourceId: string;
    requiredPermission?: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<AuditEvent> {
    return this.recordEvent({
      action: 'authz.denied',
      actorId: params.actorId,
      actorRole: params.actorRole,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      details: {
        outcome: 'denied',
        reason: 'Missing required RBAC permission',
        requiredPermission: params.requiredPermission || 'unspecified',
      },
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
    });
  }
}

export const auditServiceInstance = new AuditService();
