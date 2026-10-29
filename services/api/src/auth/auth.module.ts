/**
 * Auth Module
 * Traceability: Spec §9, §24.3, Appendix A
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import { AuthController, authControllerInstance } from './auth.controller.ts';
import { AuthService, authServiceInstance } from './auth.service.ts';
import { AuthorizationService, authorizationServiceInstance } from './authorization.service.ts';
import { AuthGuard, authGuardInstance } from './auth.guard.ts';
import { PermissionsGuard } from './permissions.guard.ts';

export class AuthModule {
  public static readonly controller = authControllerInstance;
  public static readonly service = authServiceInstance;
  public static readonly authzService = authorizationServiceInstance;
  public static readonly guard = authGuardInstance;
}

export { AuthController, AuthService, AuthorizationService, AuthGuard, PermissionsGuard };

