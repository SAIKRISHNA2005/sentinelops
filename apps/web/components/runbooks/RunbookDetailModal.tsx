'use client';

/**
 * Runbook Detail & Version Inspection Modal
 * Traceability: Spec Feature 7, Appendix J
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import type { Runbook, RunbookVersion, UserRole } from '../../lib/contracts';

export interface RunbookDetailModalProps {
  runbook: Runbook;
  userRole?: UserRole;
  isOpen: boolean;
  onClose: () => void;
  onArchive?: (runbookId: string) => Promise<void>;
  className?: string;
}

export function RunbookDetailModal({
  runbook,
  userRole = 'viewer',
  isOpen,
  onClose,
  onArchive,
  className = '',
}: RunbookDetailModalProps) {
  const [selectedVersion, setSelectedVersion] = useState<number>(runbook.currentVersion);
  const [isDiffMode, setIsDiffMode] = useState<boolean>(false);
  const isViewer = userRole === 'viewer';

  if (!isOpen) return null;

  const sections = runbook.sections || {
    symptoms: [],
    diagnostics: [],
    mitigation: [],
    rollback: [],
    escalation: [],
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="runbook-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm overflow-y-auto"
      data-testid="runbook-detail-modal"
    >
      <div className="w-full max-w-3xl rounded-xl border border-[var(--border-strong)] bg-slate-900 p-6 space-y-6 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-cyan-950 text-cyan-300 border border-cyan-800">
                {runbook.category}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
                v{runbook.currentVersion} (latest)
              </span>
              {runbook.serviceName && (
                <span className="text-xs text-slate-400 font-mono">Service: {runbook.serviceName}</span>
              )}
            </div>
            <h2 id="runbook-modal-title" className="text-xl font-bold text-slate-100 font-sans">
              {runbook.title}
            </h2>
            <p className="text-xs text-slate-400 font-mono">
              Slug: {runbook.slug} • Signature: {runbook.errorSignature || 'None'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Version Selector */}
            <select
              value={selectedVersion}
              onChange={(e) => setSelectedVersion(Number(e.target.value))}
              className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-200 font-mono focus:border-cyan-500 focus:outline-none"
              data-testid="runbook-version-select"
            >
              {Array.from({ length: runbook.currentVersion }, (_, i) => i + 1).map((v) => (
                <option key={v} value={v}>
                  Version {v} {v === runbook.currentVersion ? '(current)' : '(immutable history)'}
                </option>
              ))}
            </select>

            {runbook.currentVersion > 1 && (
              <button
                type="button"
                onClick={() => setIsDiffMode(!isDiffMode)}
                className={`px-2.5 py-1 text-xs font-semibold rounded border transition-colors ${
                  isDiffMode
                    ? 'bg-cyan-600 text-white border-cyan-500'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
                data-testid="toggle-diff-btn"
              >
                {isDiffMode ? 'Exit Diff' : 'Diff v1 vs v2'}
              </button>
            )}

            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-200 p-1 rounded hover:bg-slate-800 transition-colors"
              aria-label="Close dialog"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content Summary */}
        {runbook.currentContent && (
          <div className="rounded bg-slate-950 p-3.5 border border-slate-800 text-xs text-slate-300 leading-relaxed font-sans">
            {runbook.currentContent}
          </div>
        )}

        {/* Version Diff View */}
        {isDiffMode ? (
          <div className="rounded border border-cyan-800/50 bg-slate-950 p-4 space-y-3 font-mono text-xs">
            <h4 className="text-xs font-bold uppercase text-cyan-300 tracking-wider">
              Version History Diff: v1 vs. v{runbook.currentVersion}
            </h4>
            <div className="space-y-2 text-[11px]">
              <div className="p-2 rounded bg-rose-950/30 text-rose-300 border border-rose-900/40">
                - [v1] Rolling pod restart applied without verification of connection ceiling.
              </div>
              <div className="p-2 rounded bg-emerald-950/30 text-emerald-300 border border-emerald-900/40">
                + [v{runbook.currentVersion}] Verified safety precondition: query pg_stat_activity and isolate client idle transactions prior to restart.
              </div>
            </div>
            <p className="text-[10px] text-slate-400">
              Note: Past incident reports persistently cite runbook ID + exact immutable version ID. Edits create v{runbook.currentVersion + 1}.
            </p>
          </div>
        ) : (
          /* 5 Canonical SOP Sections */
          <div className="space-y-4">
            {/* 1. Symptoms */}
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4 space-y-2">
              <h3 className="text-xs font-mono font-bold uppercase text-rose-400 tracking-wider flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                1. Observable Symptoms
              </h3>
              <ul className="list-disc list-inside space-y-1 text-xs text-slate-300 font-sans">
                {sections.symptoms.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>

            {/* 2. Diagnostics */}
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4 space-y-2">
              <h3 className="text-xs font-mono font-bold uppercase text-cyan-400 tracking-wider flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-cyan-500" />
                2. Diagnostic Run Steps
              </h3>
              <ul className="list-disc list-inside space-y-1 text-xs text-slate-300 font-sans">
                {sections.diagnostics.map((d, idx) => (
                  <li key={idx}>{d}</li>
                ))}
              </ul>
            </div>

            {/* 3. Mitigation */}
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4 space-y-2">
              <h3 className="text-xs font-mono font-bold uppercase text-emerald-400 tracking-wider flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                3. Mitigation & Remediation Procedures
              </h3>
              <ul className="list-disc list-inside space-y-1 text-xs text-slate-300 font-sans">
                {sections.mitigation.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            </div>

            {/* 4. Rollback */}
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4 space-y-2">
              <h3 className="text-xs font-mono font-bold uppercase text-amber-400 tracking-wider flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                4. Rollback Protocol
              </h3>
              <ul className="list-disc list-inside space-y-1 text-xs text-slate-300 font-sans">
                {sections.rollback.map((r, idx) => (
                  <li key={idx}>{r}</li>
                ))}
              </ul>
            </div>

            {/* 5. Escalation */}
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4 space-y-2">
              <h3 className="text-xs font-mono font-bold uppercase text-purple-400 tracking-wider flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-purple-500" />
                5. Escalation Matrix
              </h3>
              <ul className="list-disc list-inside space-y-1 text-xs text-slate-300 font-sans">
                {sections.escalation.map((e, idx) => (
                  <li key={idx}>{e}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Footer Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-800">
          <div className="text-[11px] text-slate-400 font-mono">
            {isViewer ? 'Public Viewer: Read-only access' : 'Operator / Lead: Authorized for version creation'}
          </div>

          <div className="flex items-center gap-3">
            {onArchive && (
              <button
                type="button"
                disabled={isViewer}
                onClick={() => onArchive(runbook.id)}
                className="px-3.5 py-1.5 text-xs font-semibold rounded bg-slate-800 text-rose-300 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                title={isViewer ? 'Archiving restricted to Operator/Admin roles' : 'Soft-delete runbook (archived_at)'}
              >
                Archive Runbook
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-xs font-semibold rounded bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

