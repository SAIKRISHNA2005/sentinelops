/**
 * Auth & User Identity Controller
 * Traceability: Spec §9, Appendix A
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { UpdateUserRoleDto, UserIdentity, UserProfile } from '../contracts.ts';
import { createForbiddenError } from '../common/filters/problem-details-exception.filter.ts';
import { authServiceInstance } from './auth.service.ts';
import { authorizationServiceInstance } from './authorization.service.ts';

export class AuthController {
  /**
   * GET /api/v1/me
   * Returns current authenticated user's profile, role, and permissions
   */
  public async getMe(user?: UserIdentity): Promise<UserIdentity> {
    if (!user) {
      // Default to viewer for unauthenticated demo/fixture state
      return authServiceInstance.resolveUserIdentity('00000000-0000-0000-0000-000000000001');
    }
    return user;
  }

  /**
   * PATCH /api/v1/users/:id/role
   * Admin-only role modification endpoint
   */
  public async updateUserRole(currentUser: UserIdentity, targetUserId: string, dto: UpdateUserRoleDto): Promise<UserProfile> {
    if (!authorizationServiceInstance.checkPermission(currentUser.role, 'user:manage_roles')) {
      throw createForbiddenError("Role 'viewer' or 'responder' is not authorized to manage user roles.");
    }

    return authServiceInstance.updateUserRole(currentUser.id, targetUserId, dto.role, dto.reason || 'Administrative role update');
  }
}

export const authControllerInstance = new AuthController();

