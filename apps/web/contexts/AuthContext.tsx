'use client';

/**
 * SentinelOps Authentication & Session Context
 * Traceability: Spec §24.2, §24.3, Appendix A (RBAC Matrix)
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import type { UserProfile, UserRole, PermissionString } from '../lib/contracts';
import { hasPermission } from '../lib/contracts';

// Pre-seeded synthetic fixture profiles matching packages/contracts/src/fixtures/user-profiles.fixture.json
export const FIXTURE_PROFILES: Record<UserRole, UserProfile> = {
  viewer: {
    id: '00000000-0000-0000-0000-000000000001',
    email: 'viewer@sentinelops.test',
    displayName: 'Viewer User',
    role: 'viewer',
    createdAt: '2026-10-25T00:00:00.000Z',
    updatedAt: '2026-10-25T00:00:00.000Z',
  },
  responder: {
    id: '00000000-0000-0000-0000-000000000002',
    email: 'responder@sentinelops.test',
    displayName: 'Incident Responder',
    role: 'responder',
    createdAt: '2026-10-25T00:00:00.000Z',
    updatedAt: '2026-10-25T00:00:00.000Z',
  },
  admin: {
    id: '00000000-0000-0000-0000-000000000003',
    email: 'admin@sentinelops.test',
    displayName: 'System Administrator',
    role: 'admin',
    createdAt: '2026-10-25T00:00:00.000Z',
    updatedAt: '2026-10-25T00:00:00.000Z',
  },
  operator: {
    id: '00000000-0000-0000-0000-000000000002',
    email: 'responder@sentinelops.test',
    displayName: 'Incident Responder',
    role: 'responder',
    createdAt: '2026-10-25T00:00:00.000Z',
    updatedAt: '2026-10-25T00:00:00.000Z',
  },
  lead: {
    id: '00000000-0000-0000-0000-000000000002',
    email: 'responder@sentinelops.test',
    displayName: 'Incident Responder',
    role: 'responder',
    createdAt: '2026-10-25T00:00:00.000Z',
    updatedAt: '2026-10-25T00:00:00.000Z',
  },
};

export interface AuthContextValue {
  user: UserProfile;
  role: UserRole;
  token: string;
  isLoading: boolean;
  isAuthenticated: boolean;
  isViewer: boolean;
  switchRole: (role: UserRole) => void;
  login: (email: string, password?: string) => Promise<boolean>;
  logout: () => void;
  can: (permission: PermissionString) => boolean;
  availableProfiles: UserProfile[];
}

const STORAGE_KEY = 'sentinelops_auth_role';

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
  initialRole = 'viewer',
}: {
  children: React.ReactNode;
  initialRole?: UserRole;
}) {
  const [role, setRole] = useState<UserRole>(initialRole);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Restore saved role from localStorage on client mount
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem(STORAGE_KEY) as UserRole | null;
        if (saved && FIXTURE_PROFILES[saved]) {
          setRole(saved);
        }
      }
    } catch {
      // Ignore localStorage errors (e.g. private browsing)
    } finally {
      setIsLoading(false);
    }
  }, []);

  const switchRole = useCallback((newRole: UserRole) => {
    const target = FIXTURE_PROFILES[newRole] ? newRole : 'viewer';
    setRole(target);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, target);
      }
    } catch {
      // Ignore
    }
  }, []);

  const login = useCallback(async (email: string, _password?: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      // Find matching fixture profile or match by role name in email
      const normalized = email.toLowerCase().trim();
      let matchedRole: UserRole = 'viewer';

      if (normalized.includes('admin')) {
        matchedRole = 'admin';
      } else if (normalized.includes('responder') || normalized.includes('operator')) {
        matchedRole = 'responder';
      } else {
        matchedRole = 'viewer';
      }

      switchRole(matchedRole);
      return true;
    } finally {
      setIsLoading(false);
    }
  }, [switchRole]);

  const logout = useCallback(() => {
    // In demo / Profile H mode, logging out gracefully resets to the default public Viewer profile
    switchRole('viewer');
  }, [switchRole]);

  const can = useCallback(
    (permission: PermissionString): boolean => {
      return hasPermission(role, permission);
    },
    [role]
  );

  const user = useMemo(() => {
    return FIXTURE_PROFILES[role] || FIXTURE_PROFILES.viewer;
  }, [role]);

  // Synthetic demo token formatted as Bearer token for ApiClient
  const token = useMemo(() => {
    return `synthetic-jwt-${role}-${user.id}`;
  }, [role, user.id]);

  const availableProfiles = useMemo(() => {
    return [
      FIXTURE_PROFILES.viewer,
      FIXTURE_PROFILES.responder,
      FIXTURE_PROFILES.admin,
    ];
  }, []);

  const contextValue = useMemo<AuthContextValue>(() => ({
    user,
    role,
    token,
    isLoading,
    isAuthenticated: true,
    isViewer: role === 'viewer',
    switchRole,
    login,
    logout,
    can,
    availableProfiles,
  }), [user, role, token, isLoading, switchRole, login, logout, can, availableProfiles]);

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    // Graceful fallback for SSR or components rendered outside provider
    const fallbackUser = FIXTURE_PROFILES.viewer;
    return {
      user: fallbackUser,
      role: 'viewer',
      token: `synthetic-jwt-viewer-${fallbackUser.id}`,
      isLoading: false,
      isAuthenticated: true,
      isViewer: true,
      switchRole: () => {},
      login: async () => false,
      logout: () => {},
      can: (perm: PermissionString) => hasPermission('viewer', perm),
      availableProfiles: [
        FIXTURE_PROFILES.viewer,
        FIXTURE_PROFILES.responder,
        FIXTURE_PROFILES.admin,
      ],
    };
  }
  return ctx;
}

