/**
 * RequirePermission Decorator
 * Traceability: Spec Appendix A
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { PermissionString } from '../contracts.ts';

export const PERMISSIONS_METADATA_KEY = 'sentinelops:permissions';

export function RequirePermission(...permissions: PermissionString[]): MethodDecorator {
  return (_target: object, _propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
    Reflect.defineMetadata?.(PERMISSIONS_METADATA_KEY, permissions, descriptor.value);
    // Also attach directly as property for testing environments without reflect-metadata polyfill
    (descriptor.value as unknown as Record<string, unknown>)[PERMISSIONS_METADATA_KEY] = permissions;
    return descriptor;
  };
}

