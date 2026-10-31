'use client';

/**
 * Autonomous Investigation Results & Explanation Workspace
 * Traceability: Spec §6, §10, §11.3, Task 4
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import type { InvestigationReport, UserRole } from '../../lib/contracts';
import { HypothesisCard } from './HypothesisCard';
import { InvestigationProgressStepper } from './InvestigationProgressStepper';

export interface InvestigationResultsViewProps {
  report: InvestigationReport;
  userRole?: UserRole;
  isAnalyzing?: boolean;
  onSelectEvidence?: (evidenceId: string) => void;
  onRerun?: () => Promise<void>;
}

export function InvestigationResultsView({
  report,
  userRole = 'viewer',
  isAnalyzing = false,
  onSelectEvidence,
  onRerun,
}: InvestigationResultsViewProps) {
  const [showAllHypotheses, setShowAllHypotheses] = useState(false);

  const isDeterministic =
    report.providerUsed?.includes('deterministic') ||
    report.modelUsed?.includes('rule-engine') ||
    report.aiStatus === 'unavailable';

  const isComplete = report.status === 'complete';
  const isInconclusive = report.status === 'inconclusive';

  let statusBadgeClass = 'bg-emerald-950 text-emerald-300 border-emerald-700/60';
  let statusText = 'COMPLETE';

  if (isInconclusive) {
    statusBadgeClass = 'bg-amber-950 text-amber-300 border-amber-700/60';
    statusText = 'INCONCLUSIVE';
  } else if (report.status === 'partial') {
    statusBadgeClass = 'bg-cyan-950 text-cyan-300 border-cyan-700/60';
    statusText = 'PARTIAL';
  }

  const primaryHypothesis = report.primaryHypothesis || report.hypotheses?.[0];
  const alternateHypotheses = report.hypotheses?.filter((h) => h.id !== primaryHypothesis?.id) || [];

  return (
    <div
      data-testid="investigation-results-view"
      data-status={report.status}
      data-ai-status={report.aiStatus}
      className="space-y-6"
    >
      {/* Investigation Progress Stepper */}
      <InvestigationProgressStepper
        status={report.aiStatus}
        durationMs={report.durationMs}
        providerName={report.providerUsed}
        modelName={report.modelUsed}
      />

      {/* Header & Meta Bar */}
      <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-sm font-bold text-slate-100">
              Investigation Report: <span className="text-emerald-400">{report.incidentNumber}</span>
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${statusBadgeClass}`}>
              {statusText}
            </span>
            {isDeterministic ? (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-950/80 text-amber-300 border border-amber-700/60 uppercase">
                [DETERMINISTIC FALLBACK: RULE-BASED]
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-950/80 text-purple-300 border border-purple-700/60 uppercase">
                [AI-AUGMENTED: {report.modelUsed}]
              </span>
            )}
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-400">
              [SYNTHETIC INVESTIGATION]
            </span>
          </div>

          {onRerun && (
            <button
              type="button"
              disabled={userRole === 'viewer' || isAnalyzing}
              onClick={onRerun}
              className="px-3 py-1.5 text-xs font-mono font-semibold rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {isAnalyzing ? 'Analyzing...' : '↻ Re-run Analysis'}
            </button>
          )}
        </div>

        {/* Executive Summary */}
        <div className="rounded border border-slate-800 bg-slate-950/80 p-4 space-y-2">
          <span className="font-mono text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
            Autonomous Executive Summary
          </span>
          <p className="text-slate-200 text-xs leading-relaxed font-sans">
            {report.summary}
          </p>
        </div>

        {/* Inconclusive Warning Banner if applicable */}
        {isInconclusive && (
          <div role="alert" className="rounded border border-amber-500/40 bg-amber-950/30 p-4 space-y-2 text-amber-200">
            <div className="flex items-center gap-2 text-xs font-bold font-mono uppercase tracking-wider text-amber-300">
              <span>⚠️</span>
              <span>Investigation Inconclusive: Data Limitations Encountered</span>
            </div>
            <p className="text-xs text-amber-200/90 leading-relaxed">
              The agent was unable to validate a single root cause with high confidence (&gt; 0.80). Manual telemetry cross-check and runbook execution are recommended.
            </p>
          </div>
        )}

        {/* Hallucination Stripper Notice */}
        {report.unsupportedEvidenceIds && report.unsupportedEvidenceIds.length > 0 && (
          <div className="rounded border border-purple-800/40 bg-purple-950/20 p-3 text-xs text-purple-200 space-y-1">
            <span className="font-mono text-[10px] uppercase font-bold text-purple-300 block">
              🛡️ Hallucination Stripper Active:
            </span>
            <p className="text-[11px] text-purple-200/90">
              The citation grounding engine stripped {report.unsupportedEvidenceIds.length} uncited or fabricated evidence IDs from the model output: {report.unsupportedEvidenceIds.join(', ')}.
            </p>
          </div>
        )}
      </div>

      {/* Primary Root Cause Hypothesis */}
      {primaryHypothesis && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono">
              Primary Root Cause Hypothesis
            </h2>
            <span className="text-xs text-emerald-400 font-mono">
              Confidence: {(primaryHypothesis.confidenceScore * 100).toFixed(0)}%
            </span>
          </div>

          <HypothesisCard
            hypothesis={primaryHypothesis}
            isPrimary={true}
            defaultExpanded={true}
            onSelectEvidence={onSelectEvidence}
          />
        </div>
      )}

      {/* Alternate Candidate Hypotheses */}
      {alternateHypotheses.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-300 uppercase tracking-wider font-mono">
              Alternative / Refuted Hypotheses ({alternateHypotheses.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowAllHypotheses(!showAllHypotheses)}
              className="text-xs font-mono text-slate-400 hover:text-slate-200 transition-colors"
            >
              {showAllHypotheses ? 'Hide Alternates ▲' : 'Show Alternates ▼'}
            </button>
          </div>

          {showAllHypotheses && (
            <div className="space-y-3">
              {alternateHypotheses.map((hyp) => (
                <HypothesisCard
                  key={hyp.id}
                  hypothesis={hyp}
                  isPrimary={false}
                  defaultExpanded={false}
                  onSelectEvidence={onSelectEvidence}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Recommended Remediation Actions */}
      {report.recommendedActions && report.recommendedActions.length > 0 && (
        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
            <span>🛠️</span>
            <span>Recommended Remediation & Rollback Steps</span>
          </h2>
          <div className="space-y-2">
            {report.recommendedActions.map((action, idx) => (
              <div
                key={idx}
                className="rounded border border-slate-800 bg-slate-950/80 p-3 flex items-start gap-3 text-xs text-slate-200 font-mono"
              >
                <span className="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/60 text-[10px] shrink-0 font-bold">
                  STEP {idx + 1}
                </span>
                <span className="leading-relaxed">{action}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Data Limitations Callout */}
      {report.limitations && report.limitations.length > 0 && (
        <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-4 space-y-1.5 text-xs text-slate-400">
          <span className="font-mono text-[10px] uppercase font-bold text-slate-500 block">
            Investigation Limitations & Observability Boundaries:
          </span>
          <ul className="list-disc list-inside space-y-1 text-[11px]">
            {report.limitations.map((lim, idx) => (
              <li key={idx}>{lim}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

