/**
 * Supabase JWT & Profile Authentication Service
 * Traceability: Spec §8.1, §24.3, Appendix A, Appendix N.5
 * Authors: Sai Krishnaa (Backend & Platform Lead)
 */

import crypto from 'node:crypto';
import type { UserIdentity, UserProfile, UserRole } from '../contracts.ts';
import { createBadRequestError, createNotFoundError, createUnauthorizedError } from '../common/filters/problem-details-exception.filter.ts';
import { authorizationServiceInstance } from './authorization.service.ts';
import { auditServiceInstance } from '../audit/audit.service.ts';

export interface DecodedJwtHeader {
  alg: string;
  kid?: string;
  typ?: string;
}

export interface DecodedJwtPayload {
  sub: string;
  iss?: string;
  aud?: string | string[];
  exp?: number;
  iat?: number;
  email?: string;
  role?: string;
  [key: string]: unknown;
}

export class AuthService {
  private profiles: Map<string, UserProfile> = new Map([
    [
      '00000000-0000-0000-0000-000000000001',
      {
        id: '00000000-0000-0000-0000-000000000001',
        email: 'viewer@sentinelops.test',
        displayName: 'Viewer User',
        role: 'viewer',
        createdAt: '2026-10-25T00:00:00.000Z',
        updatedAt: '2026-10-25T00:00:00.000Z',
      },
    ],
    [
      '00000000-0000-0000-0000-000000000002',
      {
        id: '00000000-0000-0000-0000-000000000002',
        email: 'responder@sentinelops.test',
        displayName: 'Incident Responder',
        role: 'responder',
        createdAt: '2026-10-25T00:00:00.000Z',
        updatedAt: '2026-10-25T00:00:00.000Z',
      },
    ],
    [
      '00000000-0000-0000-0000-000000000003',
      {
        id: '00000000-0000-0000-0000-000000000003',
        email: 'admin@sentinelops.test',
        displayName: 'System Administrator',
        role: 'admin',
        createdAt: '2026-10-25T00:00:00.000Z',
        updatedAt: '2026-10-25T00:00:00.000Z',
      },
    ],
  ]);

  private mockJwksSecret: string = 'sentinelops-test-jwks-secret-key-32b';

  /**
   * Parses and validates a JWT token against expiration, audience, issuer and signature
   */
  public async verifyToken(token: string, options: { expectedAudience?: string; expectedIssuer?: string } = {}): Promise<DecodedJwtPayload> {
    if (!token || typeof token !== 'string') {
      throw createUnauthorizedError('Authentication token is missing or malformed.');
    }

    const parts = token.split('.');
    if (parts.length !== 3) {
      throw createUnauthorizedError('Malformed JWT structure: must contain header, payload, and signature.');
    }

    const [rawHeader, rawPayload, signature] = parts;

    let header: DecodedJwtHeader;
    let payload: DecodedJwtPayload;

    try {
      header = JSON.parse(Buffer.from(rawHeader, 'base64url').toString('utf-8'));
      payload = JSON.parse(Buffer.from(rawPayload, 'base64url').toString('utf-8'));
    } catch {
      throw createUnauthorizedError('Failed to parse JWT header or payload base64 encoding.');
    }

    if (!payload.sub) {
      throw createUnauthorizedError('Invalid JWT: missing subject identifier (sub).');
    }

    // 1. Validate Expiration
    if (typeof payload.exp === 'number') {
      const nowSeconds = Math.floor(Date.now() / 1000);
      if (payload.exp < nowSeconds) {
        throw createUnauthorizedError(`Token expired at ${new Date(payload.exp * 1000).toISOString()}`);
      }
    }

    // 2. Validate Audience
    const targetAudience = options.expectedAudience || 'authenticated';
    if (payload.aud) {
      const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
      if (!audiences.includes(targetAudience) && !audiences.includes('sentinelops')) {
        throw createUnauthorizedError(`Invalid audience: expected ${targetAudience}`);
      }
    }

    // 3. Validate Issuer
    if (options.expectedIssuer && payload.iss && payload.iss !== options.expectedIssuer) {
      throw createUnauthorizedError(`Invalid token issuer: expected ${options.expectedIssuer}`);
    }

    // 4. Validate Signature
    if (header.alg === 'none') {
      throw createUnauthorizedError('JWT algorithm "none" is strictly rejected.');
    }

    const dataToSign = `${rawHeader}.${rawPayload}`;
    const expectedHmac = crypto.createHmac('sha256', this.mockJwksSecret).update(dataToSign).digest('base64url');

    if (signature !== expectedHmac) {
      throw createUnauthorizedError('JWT signature validation failed: tampered or invalid token.');
    }

    return payload;
  }

  /**
   * Resolves authoritative user identity and permissions from the database/profiles store.
   * Client-controlled claims are deliberately ignored for role authorization.
   */
  public async resolveUserIdentity(userId: string, emailFallback?: string): Promise<UserIdentity> {
    const profile = this.profiles.get(userId);

    const role: UserRole = profile?.role || 'viewer';
    const permissions = authorizationServiceInstance.getPermissions(role);

    return {
      id: userId,
      email: profile?.email || emailFallback || `${userId}@sentinelops.test`,
      role,
      permissions,
      displayName: profile?.displayName || 'User',
    };
  }

  public async getProfile(userId: string): Promise<UserProfile> {
    const profile = this.profiles.get(userId);
    if (!profile) {
      throw createNotFoundError('UserProfile', userId);
    }
    return { ...profile };
  }

  /**
   * Admin-only role update endpoint.
   * Invariants:
   * 1. Cannot change own role (reject with 400 Bad Request)
   * 2. Target user must exist
   * 3. Emits 'user.role_changed' audit event
   */
  public async updateUserRole(adminUserId: string, targetUserId: string, newRole: UserRole, reason: string): Promise<UserProfile> {
    if (adminUserId === targetUserId) {
      throw createBadRequestError('Administrators cannot change their own role. Another administrator must perform this action.');
    }

    const targetProfile = this.profiles.get(targetUserId);
    if (!targetProfile) {
      throw createNotFoundError('UserProfile', targetUserId);
    }

    const previousRole = targetProfile.role;
    targetProfile.role = newRole;
    targetProfile.updatedAt = new Date().toISOString();
    this.profiles.set(targetUserId, targetProfile);

    await auditServiceInstance.recordEvent({
      action: 'user.role_changed',
      actorId: adminUserId,
      actorRole: 'admin',
      resourceType: 'user',
      resourceId: targetUserId,
      details: {
        previousRole,
        newRole,
        reason,
      },
    });

    return { ...targetProfile };
  }

  /**
   * Creates a signed test token for automated testing
   */
  public createTestToken(payload: Partial<DecodedJwtPayload>, secret: string = this.mockJwksSecret): string {
    const header = { alg: 'HS256', typ: 'JWT', kid: 'sentinelops-test-key-2026' };
    const fullPayload: DecodedJwtPayload = {
      sub: payload.sub || '00000000-0000-0000-0000-000000000001',
      iss: payload.iss || 'https://mock.supabase.co/auth/v1',
      aud: payload.aud || 'authenticated',
      exp: payload.exp !== undefined ? payload.exp : Math.floor(Date.now() / 1000) + 3600,
      iat: Math.floor(Date.now() / 1000),
      email: payload.email || 'viewer@sentinelops.test',
      ...payload,
    };

    const rawHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
    const rawPayload = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
    const signature = crypto.createHmac('sha256', secret).update(`${rawHeader}.${rawPayload}`).digest('base64url');

    return `${rawHeader}.${rawPayload}.${signature}`;
  }
}

export const authServiceInstance = new AuthService();
