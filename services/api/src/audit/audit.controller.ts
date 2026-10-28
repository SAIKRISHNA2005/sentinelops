/**
 * Security Audit Log Controller
 * Traceability: Spec §28.3, ADR-001
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { AuditService } from './audit.service.ts';
import { RolesGuard } from '../common/guards/roles.guard.ts';
import type { CreateAuditEventDto, UserRole } from '../contracts.ts';

export class AuditController {
  private operatorGuard = new RolesGuard(['admin', 'operator']);
  private readonly auditService: AuditService;

  constructor(auditService: AuditService = new AuditService()) {
    this.auditService = auditService;
  }

  public async getAll() {
    return this.auditService.getAuditLogs();
  }

  public async create(dto: CreateAuditEventDto, userRole?: UserRole) {
    this.operatorGuard.canActivate(userRole);
    return this.auditService.recordEvent(dto);
  }
}
