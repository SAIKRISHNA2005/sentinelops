'use client';

/**
 * Autonomous Investigation Launcher & Action Gate
 * Traceability: Spec §10, §11, §24.2, §25.3
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import type { UserRole } from '../../lib/contracts';

export interface InvestigationLauncherProps {
  incidentId: string;
  incidentNumber: string;
  serviceName: string;
  userRole: UserRole;
  isAnalyzing: boolean;
  onLaunch: () => Promise<void>;
}

export function InvestigationLauncher({
  incidentId,
  incidentNumber,
  serviceName,
  userRole,
  isAnalyzing,
  onLaunch,
}: InvestigationLauncherProps) {
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const isViewer = userRole === 'viewer';

  const handleConfirmLaunch = async () => {
    setShowConfirmModal(false);
    await onLaunch();
  };

  return (
    <>
      <div
        data-testid="investigation-launcher"
        className="rounded-lg border border-slate-800 bg-slate-900/50 p-4 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-bold text-slate-100">
              Autonomous AI Reliability Investigator
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-700/60 uppercase">
              LangGraph Agentic Engine
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Executes bounded graph cycle (max 8 tool calls) across metrics, logs, deployments and exact-SHA source frames.
          </p>
        </div>

        {/* Action Gate Button with Role Tooltip */}
        <div className="relative group inline-block">
          <button
            type="button"
            data-testid="launch-investigation-btn"
            disabled={isViewer || isAnalyzing}
            onClick={() => setShowConfirmModal(true)}
            className={`px-4 py-2 text-xs font-bold rounded flex items-center gap-2 transition-all ${
              isViewer
                ? 'bg-slate-800/80 text-slate-500 border border-slate-700 cursor-not-allowed opacity-60'
                : isAnalyzing
                ? 'bg-cyan-900/80 text-cyan-200 border border-cyan-600/70 cursor-wait'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.25)] hover:shadow-[0_0_16px_rgba(16,185,129,0.4)]'
            }`}
          >
            {isAnalyzing ? (
              <>
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-cyan-300 border-t-transparent" />
                <span>Investigating {incidentNumber}...</span>
              </>
            ) : (
              <>
                <span>⚡</span>
                <span>Run Autonomous Investigation</span>
              </>
            )}
          </button>

          {isViewer && (
            <div
              role="tooltip"
              className="absolute bottom-full right-0 mb-2 hidden group-hover:block w-64 p-2.5 text-[11px] font-sans text-center text-slate-200 bg-slate-950 border border-slate-700 rounded shadow-xl z-50 pointer-events-none"
            >
              Public Viewer persona is read-only. Switch to <strong className="text-emerald-400">Responder</strong> or <strong className="text-emerald-400">Admin</strong> in the header bar to trigger AI investigations.
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg border border-slate-700 bg-slate-900 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2">
              <span className="text-lg">🤖</span>
              <h3 className="text-base font-bold text-slate-100">
                Launch Autonomous Investigation
              </h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Triggering the AI investigation agent for <strong className="font-mono text-emerald-400">{incidentNumber}</strong> ({serviceName}).
            </p>

            <div className="rounded border border-slate-800 bg-slate-950 p-3 space-y-1.5 text-[11px] font-mono text-slate-400">
              <div>• Bounds: <span className="text-slate-200">Max 8 tool executions, 120s timeout</span></div>
              <div>• Privacy: <span className="text-slate-200">PII & credentials masked before LLM transmission</span></div>
              <div>• Citations: <span className="text-slate-200">Hallucination stripper validates every cited ID</span></div>
              <div>• Fallback: <span className="text-slate-200">Deterministic diagnostic engine if LLM unavailable</span></div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-3 py-1.5 text-xs font-semibold rounded bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmLaunch}
                className="px-4 py-1.5 text-xs font-bold rounded bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
              >
                Confirm & Run
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

