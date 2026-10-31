'use client';

/**
 * Autonomous Investigation Lifecycle Progress Stepper
 * Traceability: Spec §6, §10, §11.3
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';

export interface ProgressStep {
  id: string;
  label: string;
  description: string;
}

const STEPS: ProgressStep[] = [
  {
    id: 'context',
    label: '1. Ingest Context',
    description: 'Fetching incident alerts, service dependencies and topology',
  },
  {
    id: 'evidence',
    label: '2. Correlate Signals',
    description: 'Analyzing metrics, logs, deployments and exact-SHA source frames',
  },
  {
    id: 'hypotheses',
    label: '3. Formulate Hypotheses',
    description: 'Evaluating candidate root causes with bounded tool iterations (n ≤ 8)',
  },
  {
    id: 'remediation',
    label: '4. Ground & Propose',
    description: 'Validating citations, stripping hallucinations and generating recommendations',
  },
];

export interface InvestigationProgressStepperProps {
  status: 'ready' | 'analyzing' | 'degraded' | 'unavailable';
  currentStepIndex?: number;
  durationMs?: number;
  providerName?: string;
  modelName?: string;
}

export function InvestigationProgressStepper({
  status,
  currentStepIndex = 3,
  durationMs,
  providerName = 'OpenRouter',
  modelName = 'google/gemini-2.5-flash',
}: InvestigationProgressStepperProps) {
  const isAnalyzing = status === 'analyzing';
  const isDegraded = status === 'degraded' || status === 'unavailable';

  return (
    <div
      role="region"
      aria-label="Investigation Execution Progress"
      aria-live="polite"
      data-testid="investigation-stepper"
      data-status={status}
      className="rounded-lg border border-slate-800 bg-slate-900/60 p-5 space-y-4 shadow-sm"
    >
      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          {isAnalyzing ? (
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500" />
              </span>
              <span className="font-mono text-xs font-bold text-cyan-300 uppercase tracking-wider">
                Autonomous Investigation Running...
              </span>
            </div>
          ) : isDegraded ? (
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-amber-500" />
              <span className="font-mono text-xs font-bold text-amber-300 uppercase tracking-wider">
                Execution Degraded / Deterministic Fallback Active
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-emerald-500" />
              <span className="font-mono text-xs font-bold text-emerald-300 uppercase tracking-wider">
                Investigation Complete
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] text-slate-400">
          <span>Provider: <strong className="text-slate-200">{providerName}</strong></span>
          <span className="text-slate-600">|</span>
          <span>Model: <strong className="text-slate-200">{modelName}</strong></span>
          {durationMs !== undefined && (
            <>
              <span className="text-slate-600">|</span>
              <span>Latency: <strong className="text-emerald-400">{(durationMs / 1000).toFixed(2)}s</strong></span>
            </>
          )}
        </div>
      </div>

      {/* 4-Step Pipeline Flow */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {STEPS.map((step, idx) => {
          const isDone = !isAnalyzing || idx < currentStepIndex;
          const isActive = isAnalyzing && idx === currentStepIndex;
          const isPending = isAnalyzing && idx > currentStepIndex;

          let cardBorder = 'border-slate-800 bg-slate-950/40 text-slate-400';
          let badgeClass = 'bg-slate-800 text-slate-400';
          let icon = '○';

          if (isDone) {
            cardBorder = 'border-emerald-900/40 bg-emerald-950/10 text-slate-200';
            badgeClass = 'bg-emerald-950 text-emerald-300 border border-emerald-700/60';
            icon = '✓';
          } else if (isActive) {
            cardBorder = 'border-cyan-500/70 bg-cyan-950/20 text-cyan-100 shadow-[0_0_12px_rgba(6,182,212,0.15)]';
            badgeClass = 'bg-cyan-500 text-slate-950 font-bold';
            icon = '▶';
          }

          return (
            <div
              key={step.id}
              data-testid={`step-${step.id}`}
              className={`rounded-md border p-3 flex flex-col justify-between transition-colors ${cardBorder}`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200 font-mono text-[11px]">
                    {step.label}
                  </span>
                  <span className={`h-5 w-5 rounded-full flex items-center justify-center font-mono text-[10px] ${badgeClass}`}>
                    {icon}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">
                  {step.description}
                </p>
              </div>

              {isActive && (
                <div className="mt-2.5 h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-cyan-400 animate-pulse w-3/4 rounded-full" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

