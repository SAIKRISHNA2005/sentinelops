/**
 * Authentication and User Profile Contracts
 * Traceability: Spec §8.1, §24.3, Appendix N.5
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import type { UserRole } from './audit.ts';

export interface UserProfile {
  id: string; // UUID v4 (Supabase Auth user ID)
  email: string;
  displayName: string;
  role: UserRole;
  avatarUrl?: string;
  createdAt: string; // ISO-8601 UTC
  updatedAt: string; // ISO-8601 UTC
}

export interface UserIdentity {
  id: string; // UUID v4
  email: string;
  role: UserRole;
  permissions: string[];
  displayName?: string;
}

export interface UpdateUserRoleDto {
  role: UserRole;
  reason: string;
}

export interface AuthSession {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: UserIdentity;
}

export interface JwksKey {
  kty: string;
  kid: string;
  use?: string;
  alg: string;
  n?: string;
  e?: string;
  crv?: string;
  x?: string;
  y?: string;
}

export interface JwksResponse {
  keys: JwksKey[];
}

