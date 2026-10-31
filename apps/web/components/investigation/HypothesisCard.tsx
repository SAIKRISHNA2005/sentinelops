'use client';

/**
 * Autonomous Investigation Hypothesis Explanation Card
 * Traceability: Spec §6, §10, §11.3, Task 4
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import type { Hypothesis } from '../../lib/contracts';
import { ConfidenceBadge } from '../evidence/ConfidenceBadge';

export interface HypothesisCardProps {
  hypothesis: Hypothesis;
  isPrimary?: boolean;
  onSelectEvidence?: (evidenceId: string) => void;
  defaultExpanded?: boolean;
}

export function HypothesisCard({
  hypothesis,
  isPrimary = false,
  onSelectEvidence,
  defaultExpanded = true,
}: HypothesisCardProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const status = hypothesis.status || 'candidate';
  let statusBadgeStyle = 'bg-cyan-950/80 text-cyan-300 border-cyan-700/60';
  let statusLabel = 'CANDIDATE';

  if (status === 'validated') {
    statusBadgeStyle = 'bg-emerald-950/80 text-emerald-300 border-emerald-600/70 shadow-[0_0_8px_rgba(16,185,129,0.2)]';
    statusLabel = 'VALIDATED HYPOTHESIS';
  } else if (status === 'refuted') {
    statusBadgeStyle = 'bg-rose-950/80 text-rose-300 border-rose-700/60';
    statusLabel = 'REFUTED';
  }

  const borderClass = isPrimary
    ? 'border-emerald-500/70 bg-slate-900/90 shadow-[0_0_16px_rgba(16,185,129,0.12)]'
    : 'border-slate-800 bg-slate-900/50 hover:border-slate-700';

  return (
    <article
      data-testid={`hypothesis-card-${hypothesis.id}`}
      data-primary={isPrimary ? 'true' : 'false'}
      data-status={status}
      className={`rounded-lg border p-5 transition-all space-y-4 ${borderClass}`}
    >
      {/* Header Bar */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {isPrimary && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider uppercase bg-emerald-500 text-slate-950 shadow-sm">
                ★ PRIMARY ROOT CAUSE
              </span>
            )}
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${statusBadgeStyle}`}>
              {statusLabel}
            </span>
            <div className="relative group inline-block">
              <ConfidenceBadge
                confidence={hypothesis.confidenceLabel || 'high'}
                score={hypothesis.confidenceScore}
                showScore={true}
              />
              <div
                role="tooltip"
                className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block w-64 p-2 text-[10px] font-mono text-center text-slate-200 bg-slate-950 border border-slate-700 rounded shadow-xl z-30 pointer-events-none"
              >
                Subjective ranking score ({(hypothesis.confidenceScore * 100).toFixed(0)}%). NOT a calibrated statistical probability.
              </div>
            </div>
          </div>
          <h3 className="text-base font-semibold text-slate-100 tracking-tight leading-snug">
            {hypothesis.title}
          </h3>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-expanded={isExpanded}
          className="text-slate-400 hover:text-slate-200 text-xs font-mono px-2 py-1 rounded bg-slate-800/60 hover:bg-slate-800 transition-colors"
        >
          {isExpanded ? 'Collapse ▲' : 'Details ▼'}
        </button>
      </div>

      {/* Main Body */}
      {isExpanded && (
        <div className="space-y-3.5 pt-1 text-xs">
          {/* Narrative Reasoning */}
          <div className="rounded border border-slate-800/80 bg-slate-950/60 p-3 text-slate-300 leading-relaxed">
            <span className="font-mono text-[10px] uppercase font-bold text-slate-500 block mb-1">
              Investigator Reasoning & Causal Narrative:
            </span>
            {hypothesis.reasoning}
          </div>

          {/* Suspected Trigger & Recommended Action Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {hypothesis.suspectedTrigger && (
              <div className="rounded border border-amber-900/40 bg-amber-950/20 p-3 space-y-1">
                <span className="font-mono text-[10px] uppercase font-bold text-amber-400 flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                  Suspected Trigger
                </span>
                <p className="text-amber-200/90 font-mono text-[11px] break-all">
                  {hypothesis.suspectedTrigger}
                </p>
              </div>
            )}

            {hypothesis.recommendedAction && (
              <div className="rounded border border-emerald-900/40 bg-emerald-950/20 p-3 space-y-1">
                <span className="font-mono text-[10px] uppercase font-bold text-emerald-400 flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Recommended Action
                </span>
                <p className="text-emerald-200/90 text-[11px] leading-relaxed">
                  {hypothesis.recommendedAction}
                </p>
              </div>
            )}
          </div>

          {/* Grounded Evidence Citations */}
          {hypothesis.evidenceIds && hypothesis.evidenceIds.length > 0 && (
            <div className="space-y-1.5">
              <span className="font-mono text-[10px] uppercase font-bold text-slate-400 block">
                Grounded Evidence Citations ({hypothesis.evidenceIds.length}):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {hypothesis.evidenceIds.map((eid) => (
                  <button
                    key={eid}
                    type="button"
                    onClick={() => onSelectEvidence?.(eid)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-slate-800/90 hover:bg-emerald-950 hover:text-emerald-300 hover:border-emerald-700/60 border border-slate-700 text-slate-300 transition-colors cursor-pointer"
                    title={`Click to inspect evidence item ${eid}`}
                  >
                    <span>📎</span>
                    <span>{eid}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Counter-Evidence / Disputed Citations */}
          {hypothesis.counterEvidenceIds && hypothesis.counterEvidenceIds.length > 0 && (
            <div className="space-y-1.5">
              <span className="font-mono text-[10px] uppercase font-bold text-rose-400 block">
                Refuting / Counter-Evidence ({hypothesis.counterEvidenceIds.length}):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {hypothesis.counterEvidenceIds.map((cid) => (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => onSelectEvidence?.(cid)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 text-rose-300 transition-colors"
                  >
                    <span>⚠️</span>
                    <span>{cid}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Next Validation Checks */}
          {hypothesis.nextChecks && hypothesis.nextChecks.length > 0 && (
            <div className="space-y-1 pt-1">
              <span className="font-mono text-[10px] uppercase font-bold text-slate-400 block">
                Suggested Next Verification Checks:
              </span>
              <ul className="space-y-1 list-disc list-inside text-slate-300 text-[11px]">
                {hypothesis.nextChecks.map((chk, idx) => (
                  <li key={idx} className="leading-snug">{chk}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

