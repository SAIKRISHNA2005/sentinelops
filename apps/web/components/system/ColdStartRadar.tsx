'use client';

/**
 * Render Free-Tier Cold-Start Radar Indicator
 * Traceability: Spec §10, Profile H Architecture
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState, useEffect } from 'react';
import { ApiClient } from '../../lib/api-client.ts';

export type RadarState = 'idle' | 'waking' | 'connected' | 'timeout';

export interface ColdStartRadarProps {
  state?: RadarState;
  elapsedSeconds?: number;
  onRetry?: () => void;
}

const COLD_START_TIMEOUT_MS = 50_000; // 50-second threshold for Render free-tier wake up

export function ColdStartRadar(props: ColdStartRadarProps) {
  const [internalState, setInternalState] = useState<RadarState>('idle');
  const [internalElapsed, setInternalElapsed] = useState<number>(0);

  const activeState = props.state !== undefined ? props.state : internalState;
  const elapsed = props.elapsedSeconds !== undefined ? props.elapsedSeconds : internalElapsed;

  useEffect(() => {
    if (props.state !== undefined) return;

    let timer: NodeJS.Timeout | null = null;
    let pollInterval: NodeJS.Timeout | null = null;
    let startTime = Date.now();

    const client = new ApiClient();

    const checkHealth = async () => {
      try {
        await client.checkPing();
        setInternalState('connected');
        if (timer) clearInterval(timer);
      } catch {
        setInternalState('waking');
        const elapsedSec = Math.floor((Date.now() - startTime) / 1000);
        setInternalElapsed(elapsedSec);

        if (Date.now() - startTime >= COLD_START_TIMEOUT_MS) {
          setInternalState('timeout');
          if (timer) clearInterval(timer);
        }
      }
    };

    checkHealth();
    timer = setInterval(() => {
      const elapsedSec = Math.floor((Date.now() - startTime) / 1000);
      setInternalElapsed(elapsedSec);
      if (Date.now() - startTime >= COLD_START_TIMEOUT_MS) {
        setInternalState('timeout');
        if (timer) clearInterval(timer);
      }
    }, 1000);

    pollInterval = setInterval(checkHealth, 5000);

    return () => {
      if (timer) clearInterval(timer);
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [props.state]);

  if (activeState === 'idle' || activeState === 'connected') {
    return (
      <div className="flex items-center space-x-2 text-xs font-mono text-[var(--status-resolved)]">
        <span className="w-2 h-2 rounded-full bg-[var(--status-resolved)]" aria-hidden="true" />
        <span>Connected (Profile H)</span>
      </div>
    );
  }

  if (activeState === 'waking') {
    return (
      <div className="flex items-center space-x-2 px-2.5 py-1 rounded bg-[var(--severity-high)]/15 border border-[var(--severity-high)]/40 text-xs font-mono text-[var(--severity-high)]">
        <span className="w-2.5 h-2.5 rounded-full bg-[var(--severity-high)] animate-radar-pulse" aria-hidden="true" />
        <span>Waking backend container ({elapsed}s / ~50s threshold)...</span>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-2 px-2.5 py-1 rounded bg-[var(--severity-critical)]/15 border border-[var(--severity-critical)]/40 text-xs font-mono text-[var(--severity-critical)]">
      <span className="w-2.5 h-2.5 rounded-full bg-[var(--severity-critical)]" aria-hidden="true" />
      <span>Container wake timeout ({elapsed}s)</span>
      {props.onRetry && (
        <button
          type="button"
          onClick={props.onRetry}
          className="ml-2 underline text-white hover:text-[var(--text-primary)] focus:outline-none"
        >
          Retry
        </button>
      )}
    </div>
  );
}
