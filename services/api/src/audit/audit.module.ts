/**
 * Audit Module Definition
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { AuditController } from './audit.controller.ts';
import { AuditService } from './audit.service.ts';

export class AuditModule {
  public static readonly controllers = [AuditController];
  public static readonly providers = [AuditService];
}

