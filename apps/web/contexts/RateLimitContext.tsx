'use client';

/**
 * Global Rate Limit & Throttling Context
 * Traceability: Spec Section 12, ADR-003, ADR-005
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiClient } from '../lib/api-client';
import type { ClientRateLimitState } from '../lib/cache-fixtures';
import { FALLBACK_RATE_LIMIT_STATE } from '../lib/cache-fixtures';

interface RateLimitContextType {
  rateLimitState: ClientRateLimitState;
  isThrottled: boolean;
  countdownSeconds: number;
  dismissThrottled: () => void;
}

const RateLimitContext = createContext<RateLimitContextType>({
  rateLimitState: FALLBACK_RATE_LIMIT_STATE,
  isThrottled: false,
  countdownSeconds: 0,
  dismissThrottled: () => {},
});

export function RateLimitProvider({ children }: { children: React.ReactNode }) {
  const [rateLimitState, setRateLimitState] = useState<ClientRateLimitState>(FALLBACK_RATE_LIMIT_STATE);
  const [isThrottled, setIsThrottled] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState(0);

  useEffect(() => {
    const unsubscribe = apiClient.onRateLimitChange((state) => {
      setRateLimitState(state);
      if (state.isThrottled && state.retryAfterSeconds && state.retryAfterSeconds > 0) {
        setIsThrottled(true);
        setCountdownSeconds(state.retryAfterSeconds);
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Countdown timer when throttled
  useEffect(() => {
    if (!isThrottled || countdownSeconds <= 0) {
      if (isThrottled && countdownSeconds <= 0) {
        setIsThrottled(false);
      }
      return;
    }

    const timer = setInterval(() => {
      setCountdownSeconds((prev) => {
        if (prev <= 1) {
          setIsThrottled(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isThrottled, countdownSeconds]);

  const dismissThrottled = () => {
    setIsThrottled(false);
  };

  return (
    <RateLimitContext.Provider
      value={{
        rateLimitState,
        isThrottled,
        countdownSeconds,
        dismissThrottled,
      }}
    >
      {children}
    </RateLimitContext.Provider>
  );
}

export function useRateLimit() {
  return useContext(RateLimitContext);
}

