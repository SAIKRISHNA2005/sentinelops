'use client';

/**
 * Upstash Command Quota & Cache Diagnostics Console Card
 * Traceability: Spec Section 12, ADR-003, ADR-005 Profile H
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useEffect, useState } from 'react';
import { apiClient } from '../../lib/api-client';
import type { CacheStats } from '../../lib/contracts';
import { FALLBACK_CACHE_STATS } from '../../lib/cache-fixtures';
import { useAuth } from '../../contexts/AuthContext';

export function UpstashQuotaCard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<CacheStats>(FALLBACK_CACHE_STATS);
  const [loading, setLoading] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      const data = await apiClient.getCacheStats();
      setStats(data);
    } catch {
      // Retain fallback state gracefully
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleClearCache = async () => {
    if (user?.role === 'viewer') {
      setNotice('Public Viewer role cannot clear cache. Operator or Admin role required.');
      return;
    }

    setClearing(true);
    setNotice(null);
    try {
      const res = await apiClient.clearCache();
      setNotice(`Successfully cleared ${res.clearedKeysCount} cached keys.`);
      await fetchStats();
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'Failed to clear cache');
    } finally {
      setClearing(false);
    }
  };

  const isViewer = user?.role === 'viewer';
  const totalOps = (stats.hits || 0) + (stats.misses || 0);
  const hitRatio = stats.hitRatio !== undefined ? (stats.hitRatio * 100).toFixed(1) : (totalOps > 0 ? ((stats.hits / totalOps) * 100).toFixed(1) : '0.0');
  const commandsUsed = stats.estimatedCommandsUsed ?? stats.totalCommands ?? 0;
  const budget = stats.monthlyQuota ?? stats.upstashMonthlyBudget ?? 500000;
  const usagePercent = stats.quotaUsedPercentage ?? stats.upstashUsagePercentage ?? 0;

  // Quota bar color logic
  let quotaColorClass = 'bg-emerald-500';
  let badgeColorClass = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
  if (stats.quotaStatus === 'warning') {
    quotaColorClass = 'bg-amber-500';
    badgeColorClass = 'bg-amber-500/10 text-amber-400 border-amber-500/30';
  } else if (stats.quotaStatus === 'critical' || stats.quotaStatus === 'exceeded') {
    quotaColorClass = 'bg-rose-500';
    badgeColorClass = 'bg-rose-500/10 text-rose-400 border-rose-500/30';
  }

  // Driver badge logic
  const modeLabels: Record<string, { label: string; color: string }> = {
    upstash: { label: 'Upstash Redis REST', color: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' },
    'in-memory': { label: 'In-Memory Driver', color: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30' },
    local: { label: 'Local Redis Driver', color: 'bg-sky-500/10 text-sky-300 border-sky-500/30' },
    disabled: { label: 'Cache Disabled', color: 'bg-slate-500/10 text-slate-400 border-slate-500/30' },
  };
  const activeMode = modeLabels[stats.mode] || modeLabels['in-memory'];

  return (
    <article
      data-testid="upstash-quota-card"
      aria-label="Cache and Upstash Command Quota Telemetry"
      className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-sm space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-100">
              Cache & Upstash Command Quota
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${activeMode.color}`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {activeMode.label}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Non-authoritative ephemeral layer • Fail-open on timeout • ADR-003
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            data-testid="quota-status-pill"
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold uppercase tracking-wider ${badgeColorClass}`}
          >
            {stats.quotaStatus}
          </span>
          <button
            type="button"
            onClick={fetchStats}
            aria-label="Refresh cache stats"
            className="rounded p-1 text-slate-400 hover:text-slate-200 transition"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      {/* Progress Bar of Monthly Free-Tier Usage */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-slate-300">
          <span>Monthly Upstash Free Budget Usage</span>
          <span className="font-mono">
            <strong>{commandsUsed.toLocaleString()}</strong> /{' '}
            {budget.toLocaleString()} commands ({usagePercent}%)
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-950 border border-slate-800">
          <div
            className={`h-full ${quotaColorClass} transition-all duration-500`}
            style={{ width: `${Math.min(100, Math.max(1, usagePercent))}%` }}
          />
        </div>
        <div className="flex justify-between text-[11px] text-slate-500">
          <span>0 (Reset on 1st of month)</span>
          <span>500,000 max monthly ceiling</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
        <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-3">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">
            Cache Hits
          </span>
          <span className="text-xl font-bold font-mono text-emerald-400 mt-1 block">
            {stats.hits.toLocaleString()}
          </span>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-3">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">
            Cache Misses
          </span>
          <span className="text-xl font-bold font-mono text-slate-300 mt-1 block">
            {stats.misses.toLocaleString()}
          </span>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-3">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">
            Hit Ratio
          </span>
          <span className="text-xl font-bold font-mono text-sky-400 mt-1 block">
            {hitRatio}%
          </span>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-3">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">
            Total Writes
          </span>
          <span className="text-xl font-bold font-mono text-indigo-400 mt-1 block">
            {stats.writes.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Notice Message */}
      {notice && (
        <div
          data-testid="cache-action-notice"
          className="rounded-lg border border-slate-700 bg-slate-800/50 px-3.5 py-2 text-xs text-slate-300"
        >
          {notice}
        </div>
      )}

      {/* Role-Gated Invalidation Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
        <span className="text-xs text-slate-400">
          Bounded TTL: 15s–180s • Auto-invalidates on mutations
        </span>
        <div className="flex items-center gap-2">
          {isViewer && (
            <span className="text-[11px] text-amber-400/80 italic">
              Viewer role (read-only)
            </span>
          )}
          <button
            type="button"
            data-testid="clear-cache-button"
            onClick={handleClearCache}
            disabled={clearing || isViewer}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              isViewer
                ? 'cursor-not-allowed border border-slate-800 bg-slate-900 text-slate-500'
                : 'border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white'
            }`}
          >
            {clearing ? 'Invalidating...' : 'Invalidate Cache Keys'}
          </button>
        </div>
      </div>
    </article>
  );
}
