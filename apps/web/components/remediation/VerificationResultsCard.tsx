'use client';

/**
 * Deterministic Post-Action Telemetry Verification Card
 * Traceability: Spec Feature 9, Appendix B.5
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';
import type { VerificationResult, VerificationOutcome } from '../../lib/contracts';

export interface VerificationResultsCardProps {
  verification: VerificationResult;
  className?: string;
}

export function VerificationResultsCard({
  verification,
  className = '',
}: VerificationResultsCardProps) {
  const getOutcomeStyle = (outcome: VerificationOutcome) => {
    switch (outcome) {
      case 'IMPROVED':
        return {
          badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
          indicator: 'bg-emerald-400',
          title: 'VERIFIED RECOVERY — TELEMETRY IMPROVED',
        };
      case 'NOT_IMPROVED':
        return {
          badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
          indicator: 'bg-rose-400',
          title: 'VERIFICATION FAILED — METRICS DEGRADED',
        };
      case 'UNKNOWN':
      default:
        return {
          badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
          indicator: 'bg-amber-400',
          title: 'INCONCLUSIVE — TELEMETRY UNKNOWN',
        };
    }
  };

  const style = getOutcomeStyle(verification.outcome);
  const metricKeys = Object.keys(verification.preMeasurements || {});

  return (
    <div
      data-testid="verification-results-card"
      className={`rounded-lg border border-[var(--border-strong)] bg-[var(--surface-raised)]/90 p-5 space-y-4 shadow-xl ${className}`}
    >
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2.5">
          <span className={`h-2.5 w-2.5 rounded-full ${style.indicator} animate-pulse`} aria-hidden="true" />
          <h3 className="text-xs font-mono font-bold tracking-wider text-[var(--text-primary)]">
            POST-ACTION DETERMINISTIC VERIFICATION (FEATURE 9)
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded text-xs font-mono font-bold uppercase tracking-wider border ${style.badgeClass}`}
            data-testid="verification-outcome-badge"
          >
            {verification.outcome}
          </span>
          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
            N={verification.sampleCount} SAMPLES
          </span>
        </div>
      </div>

      {/* Explanation Quote */}
      <div className="rounded bg-[var(--surface-sunken)] p-3.5 border border-[var(--border-subtle)]">
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed font-sans">
          {verification.explanation}
        </p>
      </div>

      {/* Metric Delta Comparison Table */}
      {metricKeys.length > 0 && (
        <div className="space-y-2">
          <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
            Baseline vs. Post-Action Measurement Samples
          </span>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] text-[10px] uppercase">
                  <th className="py-2 px-2 font-medium">Metric Dimension</th>
                  <th className="py-2 px-2 font-medium">Pre-Action Baseline</th>
                  <th className="py-2 px-2 font-medium">Post-Action Window</th>
                  <th className="py-2 px-2 font-medium">Target Ceiling</th>
                  <th className="py-2 px-2 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-primary)]">
                {metricKeys.map((key) => {
                  const pre = verification.preMeasurements[key];
                  const post = verification.postMeasurements[key];
                  const ceilingKey = `${key}Ceiling`;
                  const ceiling = verification.thresholds[ceilingKey] ?? verification.thresholds[key];
                  const isRecovered = ceiling !== undefined ? post <= ceiling : true;

                  return (
                    <tr key={key} className="hover:bg-slate-800/30">
                      <td className="py-2 px-2 font-semibold text-slate-300">{key}</td>
                      <td className="py-2 px-2 text-rose-300">{pre !== undefined ? String(pre) : '—'}</td>
                      <td className="py-2 px-2 text-emerald-300 font-bold">{post !== undefined ? String(post) : '—'}</td>
                      <td className="py-2 px-2 text-slate-400">{ceiling !== undefined ? `≤ ${ceiling}` : '—'}</td>
                      <td className="py-2 px-2 text-right">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            isRecovered
                              ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-600/40'
                              : 'bg-rose-900/60 text-rose-300 border border-rose-600/40'
                          }`}
                        >
                          {isRecovered ? 'RECOVERED' : 'ELEVATED'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Truthful Scientific Guardrail Notice */}
      <div className="rounded border border-cyan-800/40 bg-cyan-950/20 p-2.5 flex items-start gap-2.5">
        <span className="text-cyan-400 font-mono text-xs font-bold shrink-0">ⓘ</span>
        <p className="text-[11px] text-cyan-200/90 leading-relaxed font-sans">
          <strong>Deterministic Guardrail:</strong> An HTTP 200 OK execution response is explicitly <em>never</em> treated as proof of resolution. Resolution must be independently proven by post-action telemetry samples. Incident state advances to <code>mitigating</code>, requiring human sign-off to resolve.
        </p>
      </div>

      <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)] pt-1">
        <span>Evaluated: {new Date(verification.evaluatedAt).toUTCString()}</span>
        <span>Conclusive: {verification.isConclusive ? 'TRUE' : 'FALSE (INSUFFICIENT DATA)'}</span>
      </div>
    </div>
  );
}

