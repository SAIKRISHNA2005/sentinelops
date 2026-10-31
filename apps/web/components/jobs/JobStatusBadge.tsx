'use client';

/**
 * Background Job Status & Execution Profile Badge
 * Traceability: Spec Section 7, Section 13, Section 28
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';
import type { JobStatus } from '../../lib/contracts.ts';

export interface JobStatusBadgeProps {
  status: JobStatus;
  isFixture?: boolean;
  className?: string;
}

export function JobStatusBadge({ status, isFixture = true, className = '' }: JobStatusBadgeProps) {
  const getStatusStyles = (s: JobStatus) => {
    switch (s) {
      case 'queued':
        return {
          bg: 'bg-amber-950/40 text-amber-300 border-amber-800/60',
          dot: 'bg-amber-400',
          label: 'Queued',
        };
      case 'claimed':
        return {
          bg: 'bg-indigo-950/40 text-indigo-300 border-indigo-800/60',
          dot: 'bg-indigo-400',
          label: 'Claimed',
        };
      case 'running':
        return {
          bg: 'bg-blue-950/40 text-blue-300 border-blue-800/60',
          dot: 'bg-blue-400 animate-pulse',
          label: 'Running',
        };
      case 'completed':
        return {
          bg: 'bg-emerald-950/40 text-emerald-300 border-emerald-800/60',
          dot: 'bg-emerald-400',
          label: 'Completed',
        };
      case 'failed':
        return {
          bg: 'bg-rose-950/40 text-rose-300 border-rose-800/60',
          dot: 'bg-rose-400',
          label: 'Failed',
        };
      case 'cancelled':
        return {
          bg: 'bg-slate-800/60 text-slate-300 border-slate-700/60',
          dot: 'bg-slate-400',
          label: 'Cancelled',
        };
      default:
        return {
          bg: 'bg-slate-800 text-slate-300 border-slate-700',
          dot: 'bg-slate-400',
          label: s,
        };
    }
  };

  const style = getStatusStyles(status);

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <span
        data-testid={`job-status-badge-${status}`}
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium border ${style.bg}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
        <span>{style.label}</span>
      </span>

      {isFixture && (
        <span
          data-testid="job-fixture-badge"
          className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono border border-indigo-500/30 text-indigo-300 bg-indigo-950/30"
          title="Executed under Profile H bounded synchronous fixture constraints"
        >
          Hosted Fixture
        </span>
      )}
    </div>
  );
}

