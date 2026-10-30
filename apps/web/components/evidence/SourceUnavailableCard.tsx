'use client';

/**
 * SentinelOps Degraded Source & Telemetry Unavailable Card
 * Traceability: Spec Appendix N.1 (No Fabricated Zeros Invariant)
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';
import type { SourceUnavailable } from '../../lib/contracts';

interface SourceUnavailableCardProps {
  unavailable: SourceUnavailable;
  className?: string;
  onRetry?: () => void;
}

export function SourceUnavailableCard({
  unavailable,
  className = '',
  onRetry,
}: SourceUnavailableCardProps) {
  const { reason, source, message, limitations, timestamp } = unavailable;

  // Format reason code into human-readable label
  const reasonLabels: Record<string, string> = {
    provider_unavailable: 'Telemetry Provider Offline',
    provider_timeout: 'Query Timed Out',
    missing_file: 'Source File Not Found in Revision',
    frame_out_of_bounds: 'Stack Frame Line Out of Bounds',
    missing_mapping: 'Unmapped Service Repository',
    mismatched_commit: 'Invalid or Missing Commit SHA',
    revoked_installation: 'GitHub App Installation Inaccessible',
    rate_limited: 'Rate Limit Exceeded',
    profile_fixture_mode: 'Hosted Demo Mode (Fixture Only)',
  };

  const reasonTitle = reasonLabels[reason] || reason.replace(/_/g, ' ').toUpperCase();

  return (
    <div
      data-testid="source-unavailable-card"
      data-reason={reason}
      className={`rounded-lg border border-amber-800/60 bg-amber-950/20 p-4 space-y-2 text-slate-200 transition-colors ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-amber-400" />
          <span className="font-mono text-xs font-bold text-amber-300 uppercase tracking-wide">
            Source Unavailable: {reasonTitle}
          </span>
        </div>
        <span className="font-mono text-[10px] text-amber-400/80 bg-amber-950/80 border border-amber-700/50 px-2 py-0.5 rounded uppercase">
          Source: {source}
        </span>
      </div>

      <p className="text-xs text-slate-300 leading-relaxed font-sans">
        {message}
      </p>

      {limitations && (
        <div className="rounded bg-slate-950/80 border border-slate-800 p-2 text-[11px] text-slate-400 font-mono">
          <strong className="text-amber-400 font-semibold uppercase">Design Boundary: </strong>
          {limitations}
        </div>
      )}

      <div className="flex items-center justify-between pt-1 text-[10px] text-slate-500 font-mono">
        <span>Recorded at: {new Date(timestamp).toLocaleTimeString()} UTC</span>
        {onRetry && (
          <button
            onClick={onRetry}
            className="text-amber-400 hover:text-amber-300 underline font-semibold transition-colors"
          >
            Retry Query
          </button>
        )}
      </div>
    </div>
  );
}

