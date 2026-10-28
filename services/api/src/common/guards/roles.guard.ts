/**
 * Role-Based Access Control (RBAC) Guard
 * Traceability: Spec §24.2, §25.3
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { UserRole } from '../../contracts.ts';
import { createForbiddenError } from '../filters/problem-details-exception.filter.ts';

export class RolesGuard {
  private readonly requiredRoles?: UserRole[];

  constructor(requiredRoles?: UserRole[]) {
    this.requiredRoles = requiredRoles;
  }

  public canActivate(userRole?: UserRole | string): boolean {
    if (!this.requiredRoles || this.requiredRoles.length === 0) {
      return true;
    }

    const currentRole = (userRole || 'viewer') as UserRole;

    if (!this.requiredRoles.includes(currentRole)) {
      throw createForbiddenError(
        `Role '${currentRole}' is not authorized to execute this operation. Required: ${this.requiredRoles.join(', ')}.`
      );
    }

    return true;
  }
}
