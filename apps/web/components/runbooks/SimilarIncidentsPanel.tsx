'use client';

/**
 * Similar Incidents & Prior Resolution Panel
 * Traceability: Spec Feature 11
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';
import type { SimilarIncidentRecord } from '../../lib/contracts';

export interface SimilarIncidentsPanelProps {
  similarIncidents: SimilarIncidentRecord[];
  isLoading?: boolean;
  className?: string;
}

export function SimilarIncidentsPanel({
  similarIncidents,
  isLoading = false,
  className = '',
}: SimilarIncidentsPanelProps) {
  if (isLoading) {
    return (
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-5 text-center text-xs text-slate-400">
        <div className="flex items-center justify-center gap-2">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          <span>Searching similar historical incidents...</span>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="similar-incidents-panel"
      className={`rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-surface)] p-5 space-y-4 shadow-lg ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2">
          <span className="text-emerald-400 font-mono text-sm font-bold">◈</span>
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-primary)]">
            SIMILAR HISTORICAL INCIDENTS & RESOLUTIONS (FEATURE 11)
          </h3>
        </div>
        <span className="text-[11px] font-mono text-[var(--text-muted)]">
          {similarIncidents.length} matches found
        </span>
      </div>

      {/* Mandatory Causation Disclaimer */}
      <div
        role="note"
        className="rounded border border-amber-600/40 bg-amber-950/20 p-3 text-xs text-amber-200 flex items-start gap-2.5"
        data-testid="similar-incidents-disclaimer"
      >
        <span className="text-amber-400 font-bold shrink-0">⚠</span>
        <p className="leading-relaxed font-sans text-[11px]">
          <strong>Analytical Disclaimer:</strong> Historical similarity does not guarantee current causation. Always verify preconditions and live telemetry before executing runbook actions.
        </p>
      </div>

      {/* Incident List */}
      <div className="space-y-3">
        {similarIncidents.map((inc) => (
          <div
            key={inc.id}
            className="rounded border border-[var(--border-subtle)] bg-[var(--surface-raised)]/70 p-4 space-y-2.5 hover:border-[var(--border-strong)] transition-all"
            data-testid={`similar-incident-${inc.id}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-emerald-400">{inc.incidentNumber}</span>
                <span className="text-xs font-semibold text-slate-200">{inc.title}</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
                  {inc.serviceName}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-slate-400">
                  Score: {Math.round(inc.similarityScore * 100)}%
                </span>
                <span className="text-[10px] font-mono text-slate-500">
                  {new Date(inc.resolvedAt).toLocaleDateString()}
                </span>
              </div>
            </div>

            {/* Prior Resolution & Worked/Unworked Badge */}
            <div className="rounded bg-[var(--surface-sunken)] p-3 border border-[var(--border-subtle)] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase font-bold text-slate-400">
                  Prior Resolution Applied
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider border ${
                    inc.resolutionWorked
                      ? 'bg-emerald-900/60 text-emerald-300 border-emerald-600/50'
                      : 'bg-rose-900/60 text-rose-300 border-rose-600/50'
                  }`}
                  data-testid={`resolution-status-${inc.id}`}
                >
                  {inc.resolutionWorked ? '✓ RESOLUTION WORKED' : '✗ RESOLUTION FAILED / INEFFECTIVE'}
                </span>
              </div>
              <p className="text-xs text-slate-300 font-sans leading-relaxed">
                {inc.priorResolution}
              </p>
            </div>
          </div>
        ))}

        {similarIncidents.length === 0 && (
          <div className="rounded border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500 font-sans">
            No historical incidents found matching the current error signature.
          </div>
        )}
      </div>
    </div>
  );
}

