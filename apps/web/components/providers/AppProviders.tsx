'use client';

/**
 * SentinelOps Application Providers Wrapper
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';
import { AuthProvider } from '../../contexts/AuthContext';
import { RateLimitProvider } from '../../contexts/RateLimitContext';

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <RateLimitProvider>{children}</RateLimitProvider>
    </AuthProvider>
  );
}
