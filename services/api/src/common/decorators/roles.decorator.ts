/**
 * RBAC Roles Decorator
 * Traceability: Spec §24.2, §25.3
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { UserRole } from '../../contracts.ts';

export const ROLES_KEY = 'roles';

export function Roles(...roles: UserRole[]) {
  return function (target: any, propertyKey?: string, descriptor?: PropertyDescriptor) {
    if (descriptor) {
      Reflect.defineMetadata(ROLES_KEY, roles, descriptor.value);
      return descriptor;
    }
    Reflect.defineMetadata(ROLES_KEY, roles, target);
    return target;
  };
}
