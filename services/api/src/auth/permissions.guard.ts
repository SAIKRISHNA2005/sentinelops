/**
 * PermissionsGuard - Granular RBAC Permission Guard
 * Traceability: Spec Appendix A (Permission Matrix)
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { PermissionString, UserIdentity } from '../contracts.ts';
import { createForbiddenError } from '../common/filters/problem-details-exception.filter.ts';
import { authorizationServiceInstance } from './authorization.service.ts';
import { auditServiceInstance } from '../audit/audit.service.ts';

export class PermissionsGuard {
  private readonly requiredPermissions: PermissionString[];

  constructor(...requiredPermissions: PermissionString[]) {
    this.requiredPermissions = requiredPermissions;
  }

  public async canActivate(user?: UserIdentity, resourceInfo?: { type: string; id: string }): Promise<boolean> {
    if (!user) {
      throw createForbiddenError('User identity could not be verified.');
    }

    if (this.requiredPermissions.length === 0) {
      return true; // No explicit permissions required
    }

    const hasAll = authorizationServiceInstance.hasAllPermissions(user.role, this.requiredPermissions);

    if (!hasAll) {
      // Record denied security audit event (Appendix G)
      await auditServiceInstance.recordAuthzDenied({
        actorId: user.id,
        actorRole: user.role,
        resourceType: (resourceInfo?.type as 'incident' | 'remediation' | 'job' | 'service' | 'user' | 'system') || 'system',
        resourceId: resourceInfo?.id || 'root',
        requiredPermission: this.requiredPermissions.join(', '),
      });

      throw createForbiddenError(
        `Role '${user.role}' lacks required permission(s): ${this.requiredPermissions.join(', ')}. Action rejected.`
      );
    }

    return true;
  }
}

