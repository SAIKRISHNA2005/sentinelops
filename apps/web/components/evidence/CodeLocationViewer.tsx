'use client';

/**
 * SentinelOps Read-Only Exact-SHA Code Location & Snippet Viewer
 * Traceability: Spec §10, §14, §15, V3 Addition
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import type { SourceSnippet, SourceUnavailable } from '../../lib/contracts';
import { ConfidenceBadge } from './ConfidenceBadge';
import { SourceUnavailableCard } from './SourceUnavailableCard';

interface CodeLocationViewerProps {
  snippet?: SourceSnippet | null;
  unavailable?: SourceUnavailable | null;
  isLoading?: boolean;
  onClose?: () => void;
  className?: string;
}

export function CodeLocationViewer({
  snippet,
  unavailable,
  isLoading = false,
  onClose,
  className = '',
}: CodeLocationViewerProps) {
  const [copiedSha, setCopiedSha] = useState(false);

  const handleCopySha = (sha: string) => {
    navigator.clipboard.writeText(sha);
    setCopiedSha(true);
    setTimeout(() => setCopiedSha(false), 2000);
  };

  if (isLoading) {
    return (
      <div className={`rounded-lg border border-slate-800 bg-slate-950/90 p-8 text-center space-y-3 ${className}`}>
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent mx-auto" />
        <span className="font-mono text-xs text-slate-400 block">
          Resolving exact-SHA code location from repository...
        </span>
      </div>
    );
  }

  if (unavailable) {
    return (
      <div className={`space-y-2 ${className}`}>
        {onClose && (
          <div className="flex justify-end">
            <button
              onClick={onClose}
              className="text-xs text-slate-400 hover:text-slate-200 transition-colors font-mono"
            >
              &times; Close Code Inspector
            </button>
          </div>
        )}
        <SourceUnavailableCard unavailable={unavailable} />
      </div>
    );
  }

  if (!snippet) {
    return null;
  }

  const {
    repository,
    commitSha,
    filePath,
    targetLine,
    startLine,
    endLine,
    lines,
    confidence,
    source,
  } = snippet;

  return (
    <div
      data-testid="code-location-viewer"
      className={`rounded-lg border border-slate-800 bg-slate-950 overflow-hidden shadow-2xl ${className}`}
    >
      {/* Code Inspector Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/80 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
          <span className="font-mono text-xs font-bold text-slate-200">
            {filePath}
          </span>
          <span className="text-slate-600">/</span>
          <span className="font-mono text-xs text-emerald-400 font-semibold">
            Line {targetLine}
          </span>
          <ConfidenceBadge confidence={confidence} />
        </div>

        <div className="flex items-center gap-2">
          {/* Exact Commit SHA Badge */}
          <div className="flex items-center rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] font-mono text-slate-300">
            <span className="text-slate-400 mr-1.5">SHA:</span>
            <span className="font-bold text-cyan-300" title={commitSha}>
              {commitSha.slice(0, 7)}
            </span>
            <button
              onClick={() => handleCopySha(commitSha)}
              className="ml-2 text-slate-400 hover:text-slate-200 transition-colors text-[10px]"
              title="Copy full 40-character SHA"
            >
              {copiedSha ? '✓ Copied' : 'Copy'}
            </button>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors"
              title="Close Code Viewer"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Sub-header Metadata Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/60 bg-slate-900/40 px-4 py-1.5 text-[10px] font-mono text-slate-400">
        <div>
          <span>Repository: </span>
          <strong className="text-slate-300">{repository}</strong>
        </div>
        <div>
          <span>Bounded Window: </span>
          <strong className="text-slate-300">Lines {startLine}–{endLine} ({lines.length} lines, max 50)</strong>
        </div>
        <div>
          <span>Source: </span>
          <strong className="text-slate-300 uppercase">{source}</strong>
        </div>
      </div>

      {/* Code Snippet Lines Container */}
      <div className="overflow-x-auto p-2 font-mono text-xs leading-relaxed max-h-96">
        <table className="w-full border-collapse">
          <tbody>
            {lines.map((line) => {
              const isTarget = line.lineNumber === targetLine || line.isTarget;

              return (
                <tr
                  key={line.lineNumber}
                  data-line-number={line.lineNumber}
                  data-is-target={isTarget ? 'true' : undefined}
                  className={
                    isTarget
                      ? 'bg-emerald-950/40 border-l-4 border-emerald-500 font-semibold'
                      : 'hover:bg-slate-900/50'
                  }
                >
                  {/* Line Number Column */}
                  <td className="w-12 select-none pr-3 text-right text-[11px] text-slate-400 align-top py-0.5">
                    {line.lineNumber}
                  </td>

                  {/* Target Indicator Column */}
                  <td className="w-6 select-none text-center text-[11px] align-top py-0.5">
                    {isTarget ? (
                      <span className="text-emerald-400 font-bold" title="Target Stack-Frame Line">
                        ▶
                      </span>
                    ) : null}
                  </td>

                  {/* Code Content Column */}
                  <td
                    className={`pl-2 pr-4 font-mono whitespace-pre py-0.5 ${
                      isTarget ? 'text-emerald-200' : 'text-slate-300'
                    }`}
                  >
                    {line.content || ' '}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Safety Notice Footer */}
      <div className="border-t border-slate-800/80 bg-slate-950 px-4 py-2 text-[10px] font-mono text-slate-400 flex items-center justify-between">
        <span>Bounded read-only window capped at 50 lines to prevent memory exhaustion</span>
        <span className="text-emerald-400">Exact Immutable Revision Verified</span>
      </div>
    </div>
  );
}

