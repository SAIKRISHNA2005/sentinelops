'use client';

/**
 * Background Job Execution Progress Stepper Component
 * Traceability: Spec Section 7, Section 13, Section 28, WCAG 2.1 AA
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';
import type { JobRecord } from '../../lib/contracts.ts';

export interface JobProgressStepperProps {
  job: JobRecord;
  className?: string;
}

export function JobProgressStepper({ job, className = '' }: JobProgressStepperProps) {
  const steps = [
    { key: 'queued', label: 'Enqueued', description: 'Queued in transactional Postgres table' },
    { key: 'claimed', label: 'Claimed', description: 'Locked by worker with active lease' },
    { key: 'running', label: 'Processing', description: 'Executing deterministic task' },
    {
      key: 'finished',
      label: job.status === 'failed' ? 'Failed' : job.status === 'cancelled' ? 'Cancelled' : 'Completed',
      description:
        job.status === 'failed'
          ? 'Terminated after retry attempts'
          : job.status === 'cancelled'
          ? 'Cancelled by operator'
          : 'Result persisted authoritatively',
    },
  ];

  const getStepIndex = (status: JobRecord['status']): number => {
    switch (status) {
      case 'queued':
        return 0;
      case 'claimed':
        return 1;
      case 'running':
        return 2;
      case 'completed':
      case 'failed':
      case 'cancelled':
        return 3;
      default:
        return 0;
    }
  };

  const currentStepIdx = getStepIndex(job.status);
  const isTerminal = ['completed', 'failed', 'cancelled'].includes(job.status);

  return (
    <div
      role="region"
      aria-label="Background Job Execution Stepper"
      aria-live="polite"
      className={`rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-surface)]/60 p-4 space-y-4 ${className}`}
    >
      {/* Top Header Row: Job ID, Priority, Attempts & Lease */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[var(--text-muted)]">Job ID:</span>
          <span className="font-mono font-medium text-[var(--text-primary)]">{job.id.slice(0, 13)}...</span>
          <span className="rounded bg-[var(--surface-raised)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
            Priority {job.priority} {job.priority === 1 ? '(Critical)' : '(Standard)'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[var(--text-muted)]">
            Attempts: <strong className="text-[var(--text-primary)]">{job.attempts}</strong>/{job.maxAttempts}
          </span>
          {job.lockedBy && (
            <span className="font-mono text-[10px] text-indigo-300 bg-indigo-950/40 border border-indigo-800/40 px-2 py-0.5 rounded">
              Worker: {job.lockedBy}
            </span>
          )}
        </div>
      </div>

      {/* Visual Stepper Track */}
      <div className="grid grid-cols-4 gap-2 pt-2">
        {steps.map((step, idx) => {
          const isCompleted = idx < currentStepIdx || (idx === currentStepIdx && isTerminal && job.status === 'completed');
          const isCurrent = idx === currentStepIdx && !isTerminal;
          const isFailedStep = idx === 3 && job.status === 'failed';
          const isCancelledStep = idx === 3 && job.status === 'cancelled';

          let stepColor = 'bg-slate-800 text-slate-500 border-slate-700';
          let barColor = 'bg-slate-800';

          if (isCompleted) {
            stepColor = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50';
            barColor = 'bg-emerald-500';
          } else if (isCurrent) {
            stepColor = 'bg-blue-500/20 text-blue-400 border-blue-500/50 shadow-[0_0_12px_rgba(59,130,246,0.3)] animate-pulse';
            barColor = 'bg-blue-500';
          } else if (isFailedStep) {
            stepColor = 'bg-rose-500/20 text-rose-400 border-rose-500/50';
            barColor = 'bg-rose-500';
          } else if (isCancelledStep) {
            stepColor = 'bg-slate-700/40 text-slate-400 border-slate-600';
            barColor = 'bg-slate-600';
          }

          return (
            <div key={step.key} className="space-y-1.5 text-center">
              <div className="relative flex items-center justify-center">
                <div
                  className={`w-7 h-7 rounded-full border flex items-center justify-center font-mono text-xs font-bold transition-all ${stepColor}`}
                >
                  {isCompleted ? '✓' : isFailedStep ? '✗' : isCancelledStep ? '⊘' : idx + 1}
                </div>
              </div>
              <p className="text-xs font-semibold text-[var(--text-primary)] leading-tight">{step.label}</p>
              <p className="text-[10px] text-[var(--text-muted)] hidden sm:block leading-tight">{step.description}</p>
            </div>
          );
        })}
      </div>

      {/* Error or Cancellation Notification */}
      {job.errorMessage && (
        <div
          role="alert"
          className="rounded border border-rose-500/40 bg-rose-950/20 p-2.5 text-xs text-rose-300 flex items-start gap-2"
        >
          <span className="text-rose-400 font-bold">Error:</span>
          <span>{job.errorMessage}</span>
        </div>
      )}

      {/* Result Summary Notification */}
      {job.result && (
        <div className="rounded border border-emerald-500/40 bg-emerald-950/20 p-2.5 text-xs text-emerald-300 flex items-start justify-between gap-2">
          <div>
            <span className="text-emerald-400 font-bold block mb-0.5">Execution Result:</span>
            <span className="text-emerald-200/90 font-mono text-[11px]">
              {(job.result.summary as string) || (job.result.diagnosticFinding as string) || 'Completed deterministically'}
            </span>
          </div>
          {job.completedAt && (
            <span className="text-[10px] font-mono text-emerald-400/80 shrink-0">
              {new Date(job.completedAt).toLocaleTimeString()}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

