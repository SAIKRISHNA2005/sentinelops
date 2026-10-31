'use client';

/**
 * Interactive Rate Limiting & Throttling Banner
 * Traceability: Spec Section 12, ADR-003, ADR-005
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';
import { useRateLimit } from '../../contexts/RateLimitContext';

export function RateLimitBanner() {
  const { rateLimitState, isThrottled, countdownSeconds, dismissThrottled } = useRateLimit();

  if (isThrottled) {
    const totalWait = rateLimitState.retryAfterSeconds || 15;
    const progressPercent = totalWait > 0 ? Math.max(0, Math.min(100, ((totalWait - countdownSeconds) / totalWait) * 100)) : 100;

    return (
      <section
        role="alert"
        aria-live="assertive"
        data-testid="rate-limit-throttled-banner"
        className="relative overflow-hidden rounded-xl border border-rose-500/50 bg-rose-950/40 p-4 backdrop-blur-md shadow-lg shadow-rose-950/20"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-500/20 border border-rose-500/40">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500" />
              </span>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-rose-200">
                Rate Limit Cooldown Active (HTTP 429)
              </h3>
              <p className="text-xs text-rose-300/80">
                Server sliding-window quota reached ({rateLimitState.limit} req/min). Resuming automatically in{' '}
                <span className="font-mono font-bold text-rose-100">{countdownSeconds}s</span>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <span className="font-mono text-xs text-rose-300/70">
              Quota reset in {countdownSeconds}s
            </span>
            <button
              type="button"
              onClick={dismissThrottled}
              data-testid="dismiss-rate-limit-button"
              className="rounded px-2.5 py-1 text-xs font-medium text-rose-200 hover:bg-rose-900/60 transition"
              aria-label="Dismiss rate limit warning"
            >
              Dismiss
            </button>
          </div>
        </div>

        {/* Dynamic Countdown Progress Bar */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-rose-950/80 border border-rose-800/40">
          <div
            className="h-full bg-gradient-to-r from-rose-500 to-amber-500 transition-all duration-1000 ease-linear"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </section>
    );
  }

  // Warning when quota is low (<= 10 remaining)
  if (rateLimitState.remaining <= 10 && rateLimitState.remaining > 0) {
    return (
      <aside
        role="status"
        aria-live="polite"
        data-testid="rate-limit-warning-pill"
        className="rounded-lg border border-amber-500/40 bg-amber-950/20 px-3.5 py-2 flex items-center justify-between text-xs text-amber-300"
      >
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
          <span>
            API Rate Limit Notice: <strong className="font-mono">{rateLimitState.remaining}</strong> of{' '}
            <span className="font-mono">{rateLimitState.limit}</span> requests remaining in active window.
          </span>
        </div>
        <span className="font-mono text-[11px] text-amber-400/70">Sliding Window Protection</span>
      </aside>
    );
  }

  return null;
}

