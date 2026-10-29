/**
 * Authorization & Permission Verification Service
 * Traceability: Spec Appendix A (Permission Matrix)
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { getPermissionsForRole, hasPermission, type PermissionString, type UserRole } from '../contracts.ts';

export class AuthorizationService {
  /**
   * Resolves granted permissions for a given user role
   */
  public getPermissions(role: UserRole | string): string[] {
    return getPermissionsForRole(role);
  }

  /**
   * Verifies if a user role has the required permission (deny by default)
   */
  public checkPermission(role: UserRole | string, requiredPermission: PermissionString | string): boolean {
    if (!role) {
      return false; // Deny by default
    }
    return hasPermission(role, requiredPermission);
  }

  /**
   * Validates if a user role has all of the specified permissions
   */
  public hasAllPermissions(role: UserRole | string, permissions: (PermissionString | string)[]): boolean {
    return permissions.every((perm) => this.checkPermission(role, perm));
  }
}

export const authorizationServiceInstance = new AuthorizationService();

