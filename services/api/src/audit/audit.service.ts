/**
 * Security Audit Log Service
 * Traceability: Spec §28.3, ADR-001, ADR-006, Appendix Q.3
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { AuditEvent, CreateAuditEventDto } from '../contracts.ts';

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
    const newLog: AuditEvent = {
      id: crypto.randomUUID(),
      action: dto.action,
      actorId: dto.actorId,
      actorRole: dto.actorRole,
      resourceType: dto.resourceType,
      resourceId: dto.resourceId,
      timestamp: new Date().toISOString(),
      details: dto.details,
      ipAddress: dto.ipAddress,
      userAgent: dto.userAgent,
      isFixture: dto.isFixture ?? true,
    };

    this.auditLogs.unshift(newLog);
    return newLog;
  }
}
