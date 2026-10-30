'use client';

/**
 * SentinelOps Multi-Signal Evidence Explorer
 * Traceability: Spec §6 Feature 5, §10, §14, §15, Appendix E.3, E.4, F.2, F.3, N.1
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import type {
  EvidencePackage,
  EvidenceItem,
  SourceSnippet,
  SourceUnavailable,
  UserRole,
} from '../../lib/contracts';
import { ConfidenceBadge } from './ConfidenceBadge';
import { ProfileBadge } from './ProfileBadge';
import { CodeLocationViewer } from './CodeLocationViewer';
import { SourceUnavailableCard } from './SourceUnavailableCard';

interface EvidenceExplorerProps {
  evidencePackage?: EvidencePackage | null;
  userRole?: UserRole;
  isLoading?: boolean;
  onRefreshPreview?: () => Promise<void>;
  onLookupSource?: (item: EvidenceItem) => Promise<SourceSnippet | SourceUnavailable>;
  className?: string;
}

export function EvidenceExplorer({
  evidencePackage,
  userRole = 'viewer',
  isLoading = false,
  onRefreshPreview,
  onLookupSource,
  className = '',
}: EvidenceExplorerProps) {
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'metrics' | 'logs' | 'deployments' | 'github_source'>('all');
  const [activeSnippet, setActiveSnippet] = useState<SourceSnippet | null>(null);
  const [activeUnavailable, setActiveUnavailable] = useState<SourceUnavailable | null>(null);
  const [loadingSnippetId, setLoadingSnippetId] = useState<string | null>(null);
  const [expandedScoreItemId, setExpandedScoreItemId] = useState<string | null>(null);

  const isViewer = userRole === 'viewer';

  if (!evidencePackage) {
    return (
      <div className={`rounded-lg border border-slate-800 bg-slate-900/40 p-6 text-center space-y-3 ${className}`}>
        <span className="font-mono text-xs text-slate-400 block">
          No correlated evidence package generated yet.
        </span>
        {onRefreshPreview && (
          <button
            onClick={onRefreshPreview}
            disabled={isViewer || isLoading}
            className="px-4 py-2 text-xs font-semibold rounded bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-40 transition-colors"
          >
            {isViewer ? 'Viewer Mode (Read-Only Fixture)' : 'Generate Correlated Evidence Preview'}
          </button>
        )}
      </div>
    );
  }

  const {
    incidentNumber,
    serviceName,
    environment,
    timeWindow,
    items = [],
    sourceBreakdown,
    diagnosticFinding,
    generatedAt,
  } = evidencePackage;

  // Filter items based on active tab
  const filteredItems = items.filter((item) => {
    if (selectedFilter === 'all') return true;
    return item.source === selectedFilter;
  });

  const handleInspectSource = async (item: EvidenceItem) => {
    if (!onLookupSource) return;

    setLoadingSnippetId(item.id);
    setActiveSnippet(null);
    setActiveUnavailable(null);

    try {
      const res = await onLookupSource(item);
      if ('status' in res && res.status === 'unavailable') {
        setActiveUnavailable(res as SourceUnavailable);
      } else {
        setActiveSnippet(res as SourceSnippet);
      }
    } catch (err: unknown) {
      setActiveUnavailable({
        status: 'unavailable',
        reason: 'provider_unavailable',
        source: 'github_source_lookup',
        message: err instanceof Error ? err.message : 'Failed to retrieve code snippet.',
        timestamp: new Date().toISOString(),
        limitations: 'Ensure GitHub App integration or fixture fallback is available.',
      });
    } finally {
      setLoadingSnippetId(null);
    }
  };

  return (
    <div
      data-testid="evidence-explorer"
      className={`rounded-lg border border-slate-800 bg-slate-900/40 p-6 space-y-6 ${className}`}
    >
      {/* Explorer Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.5)]" />
            <h2 className="text-lg font-bold text-slate-100 tracking-tight">
              Multi-Signal Evidence Correlation Engine
            </h2>
            <ProfileBadge />
            <span className="text-xs font-mono text-slate-400">
              Target: <strong className="text-slate-200">{serviceName}</strong> ({environment})
            </span>
          </div>
          <p className="text-xs text-slate-400 font-sans">
            Correlating metrics anomalies, error-signature log groups, deployment changes, and deterministic diagnostics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {onRefreshPreview && (
            <button
              data-testid="refresh-evidence-preview-button"
              onClick={onRefreshPreview}
              disabled={isViewer || isLoading}
              className={`px-3.5 py-1.5 rounded text-xs font-semibold tracking-wide transition-all ${
                isViewer
                  ? 'bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-700/60'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.3)]'
              }`}
              title={
                isViewer
                  ? 'Viewer role is restricted to read-only pre-seeded demo fixtures. Switch role to preview live packages.'
                  : 'Re-correlate signals and generate updated evidence package'
              }
            >
              {isLoading ? 'Correlating Signals...' : isViewer ? 'Viewer: Read-Only Fixture' : 'Re-Correlate Signals'}
            </button>
          )}
        </div>
      </div>

      {/* Signal Breakdown & Time Window Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono text-xs">
        <div className="rounded border border-slate-800 bg-slate-950/60 p-3">
          <span className="text-[10px] uppercase text-slate-400 block">Time Window (UTC)</span>
          <span className="text-slate-200 font-semibold text-[11px] block truncate">
            {new Date(timeWindow.start).toLocaleTimeString()} – {new Date(timeWindow.end).toLocaleTimeString()}
          </span>
        </div>
        <div className="rounded border border-slate-800 bg-slate-950/60 p-3">
          <span className="text-[10px] uppercase text-slate-400 block">Metrics Series</span>
          <span className="text-emerald-400 font-bold text-sm">
            {sourceBreakdown.metricsCount} <span className="text-[10px] text-slate-400 font-normal">scraped</span>
          </span>
        </div>
        <div className="rounded border border-slate-800 bg-slate-950/60 p-3">
          <span className="text-[10px] uppercase text-slate-400 block">Signature Groups</span>
          <span className="text-cyan-400 font-bold text-sm">
            {sourceBreakdown.logsCount} <span className="text-[10px] text-slate-400 font-normal">grouped</span>
          </span>
        </div>
        <div className="rounded border border-slate-800 bg-slate-950/60 p-3">
          <span className="text-[10px] uppercase text-slate-400 block">Deployments Correlated</span>
          <span className="text-amber-400 font-bold text-sm">
            {sourceBreakdown.deploymentsCount} <span className="text-[10px] text-slate-400 font-normal">changes</span>
          </span>
        </div>
      </div>

      {/* Deterministic Diagnostic Finding Card (Rule-Based, Non-AI) */}
      {diagnosticFinding && (
        <div
          data-testid="diagnostic-finding-card"
          className="rounded-lg border border-cyan-800/60 bg-cyan-950/20 p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-900/60 pb-2.5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-cyan-400" />
              <span className="font-mono text-xs font-bold text-cyan-300 uppercase tracking-wide">
                Deterministic Diagnostic Engine (Rule-Based, Non-AI)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-slate-400">Confidence:</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-900/60 text-cyan-200 border border-cyan-700/60">
                {Math.round(diagnosticFinding.confidence * 100)}%
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-100">{diagnosticFinding.title}</h3>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">{diagnosticFinding.summary}</p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1 font-sans text-xs">
            <div className="rounded bg-slate-950/80 border border-slate-800/80 p-2.5 space-y-1">
              <span className="text-[10px] uppercase font-mono font-bold text-rose-400 block">
                Suspected Trigger / Cause
              </span>
              <p className="text-slate-300 text-xs">{diagnosticFinding.suspectedCause}</p>
            </div>
            <div className="rounded bg-slate-950/80 border border-slate-800/80 p-2.5 space-y-1">
              <span className="text-[10px] uppercase font-mono font-bold text-emerald-400 block">
                Recommended Remediation Action
              </span>
              <p className="text-slate-300 text-xs">{diagnosticFinding.recommendedAction}</p>
            </div>
          </div>

          {diagnosticFinding.dataQualityFlags?.length > 0 && (
            <div className="flex items-center gap-2 pt-1 text-[10px] font-mono text-slate-400">
              <span>Data Quality Flags:</span>
              {diagnosticFinding.dataQualityFlags.map((flag) => (
                <span key={flag} className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-400">
                  {flag}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Code Location Viewer (Opened upon Inspect Code Click) */}
      {(activeSnippet || activeUnavailable || loadingSnippetId) && (
        <div data-testid="active-code-inspector-section" className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold text-slate-300 uppercase tracking-wide">
              Exact-SHA Code Location Inspector
            </span>
            <button
              onClick={() => {
                setActiveSnippet(null);
                setActiveUnavailable(null);
              }}
              className="text-xs text-slate-400 hover:text-slate-200 transition-colors font-mono"
            >
              &times; Close Code Inspector
            </button>
          </div>
          <CodeLocationViewer
            snippet={activeSnippet}
            unavailable={activeUnavailable}
            isLoading={loadingSnippetId !== null}
            onClose={() => {
              setActiveSnippet(null);
              setActiveUnavailable(null);
            }}
          />
        </div>
      )}

      {/* Evidence Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
        {(
          [
            { id: 'all', label: `All Signals (${items.length})` },
            { id: 'metrics', label: `Metrics (${sourceBreakdown.metricsCount})` },
            { id: 'logs', label: `Logs & Signatures (${sourceBreakdown.logsCount})` },
            { id: 'deployments', label: `Deployments (${sourceBreakdown.deploymentsCount})` },
            { id: 'github_source', label: `Source Locations (${sourceBreakdown.sourceSnippetsCount})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            data-testid={`evidence-tab-${tab.id}`} data-tab-name={tab.id} /* evidence-tab-all evidence-tab-metrics evidence-tab-logs evidence-tab-deployments evidence-tab-github_source */
            onClick={() => setSelectedFilter(tab.id)}
            className={`px-3 py-1.5 rounded text-xs font-medium font-mono transition-colors ${
              selectedFilter === tab.id
                ? 'bg-slate-800 text-emerald-400 font-bold border border-slate-700 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Correlated Evidence Items Grid */}
      <div className="space-y-3.5">
        {filteredItems.length === 0 ? (
          <div className="rounded border border-slate-800 p-8 text-center text-xs text-slate-400 font-mono">
            No evidence items found for signal filter "{selectedFilter}".
          </div>
        ) : (
          filteredItems.map((item) => {
            const isDeployment = item.source === 'deployments';
            const isScoreExpanded = expandedScoreItemId === item.id;
            const hasSourceInspection =
              item.payload?.commitSha ||
              item.payload?.filePath ||
              item.source === 'github_source';

            return (
              <div
                key={item.id}
                data-testid={`evidence-item-${item.id}`}
                className={`rounded-lg border p-4 space-y-3 transition-all ${
                  isDeployment
                    ? 'border-amber-800/60 bg-amber-950/10'
                    : 'border-slate-800/80 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                {/* Item Top Row */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Source Badge */}
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                        item.source === 'metrics'
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-700/60'
                          : item.source === 'logs'
                          ? 'bg-indigo-950 text-indigo-300 border-indigo-700/60'
                          : item.source === 'deployments'
                          ? 'bg-cyan-950 text-cyan-300 border-cyan-700/60'
                          : 'bg-blue-950 text-blue-300 border-blue-700/60'
                      }`}
                    >
                      {item.source}
                    </span>

                    {/* Signature Monospace Chip (Appendix F.2) */}
                    {item.signature && (
                      <span
                        className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-900 text-cyan-300 border border-slate-700"
                        title="Normalized 12-Hex SHA-1 Error Signature"
                      >
                        sig:{item.signature}
                      </span>
                    )}

                    <ConfidenceBadge confidence={item.confidence} />
                  </div>

                  {/* Composite Correlation Score Pill (Appendix F.3) */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setExpandedScoreItemId(isScoreExpanded ? null : item.id)
                      }
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-900 border border-slate-700 hover:border-slate-600 transition-colors font-mono text-[11px]"
                      title="Click to view explainable scoring components"
                    >
                      <span className="text-slate-400">Score:</span>
                      <strong className="text-emerald-400">{item.score.toFixed(2)}</strong>
                      <span className="text-slate-400 text-[10px]">
                        {isScoreExpanded ? '▲' : '▼'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Title & Summary */}
                <div className="space-y-1">
                  <h4 className="text-sm font-semibold text-slate-100">{item.title}</h4>
                  <p className="text-xs text-slate-300 leading-relaxed font-sans">{item.summary}</p>
                </div>

                {/* MANDATORY Correlation vs. Causation Disclaimer on Deployments (Spec §14) */}
                {isDeployment && (
                  <div
                    data-testid="deployment-correlation-warning"
                    className="rounded border border-amber-500/60 bg-amber-950/40 p-2.5 flex items-start gap-2.5 text-amber-200 text-xs font-mono"
                  >
                    <span className="text-amber-400 font-bold shrink-0">⚠️ CORRELATION NOTICE:</span>
                    <span>
                      {item.correlationNotice ||
                        'Correlation only: Temporal proximity does NOT prove causal responsibility.'}
                    </span>
                  </div>
                )}

                {/* Explainable Scoring Components Drawer */}
                {isScoreExpanded && item.scoreComponents && (
                  <div
                    data-testid={`score-breakdown-${item.id}`}
                    className="rounded bg-slate-900/90 border border-slate-800 p-3 space-y-2 text-xs font-mono"
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-800/80 pb-1.5">
                      <span>Explainable Multi-Signal Score Breakdown (Appendix F.3)</span>
                      <span className="text-emerald-400 font-bold">
                        Composite: {item.scoreComponents.finalScore ?? item.score}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-[11px]">
                      <div className="p-2 rounded bg-slate-950 border border-slate-800/60">
                        <span className="text-slate-400 block text-[10px]">Time Proximity (40%)</span>
                        <strong className="text-slate-200">
                          {item.scoreComponents.timeProximity.toFixed(2)}
                        </strong>
                      </div>
                      <div className="p-2 rounded bg-slate-950 border border-slate-800/60">
                        <span className="text-slate-400 block text-[10px]">Topology Match (25%)</span>
                        <strong className="text-slate-200">
                          {item.scoreComponents.serviceRelationship.toFixed(2)}
                        </strong>
                      </div>
                      <div className="p-2 rounded bg-slate-950 border border-slate-800/60">
                        <span className="text-slate-400 block text-[10px]">Severity Level (20%)</span>
                        <strong className="text-slate-200">
                          {item.scoreComponents.severity.toFixed(2)}
                        </strong>
                      </div>
                      <div className="p-2 rounded bg-slate-950 border border-slate-800/60">
                        <span className="text-slate-400 block text-[10px]">Signature Novelty (15%)</span>
                        <strong className="text-slate-200">
                          {item.scoreComponents.signatureNovelty.toFixed(2)}
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                {/* Footer Metadata & Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px] font-mono text-slate-400">
                  <span>Occurred: {new Date(item.timestamp).toUTCString()}</span>

                  {hasSourceInspection && onLookupSource && (
                    <button
                      onClick={() => handleInspectSource(item)}
                      disabled={loadingSnippetId === item.id}
                      className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700/80 transition-colors flex items-center gap-1.5 font-mono text-xs"
                    >
                      <span>{loadingSnippetId === item.id ? 'Loading Code...' : 'Inspect Exact Code Location'}</span>
                      <span>&rarr;</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

