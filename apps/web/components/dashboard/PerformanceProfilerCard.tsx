'use client';

/**
 * Client-Side Latency & Request Deduplication Performance Card
 * Traceability: Spec Section 12, §14.3, ADR-003, ADR-005 Profile H
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useEffect, useState } from 'react';
import { globalProfiler, type LatencySample, type ProfilerSummary } from '../../lib/performance-profiler';

export function PerformanceProfilerCard() {
  const [summary, setSummary] = useState<ProfilerSummary>(globalProfiler.getSummary());
  const [samples, setSamples] = useState<LatencySample[]>(globalProfiler.getRecentSamples());

  const refreshProfiler = () => {
    setSummary(globalProfiler.getSummary());
    setSamples(globalProfiler.getRecentSamples());
  };

  useEffect(() => {
    refreshProfiler();
    const interval = setInterval(refreshProfiler, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleClear = () => {
    globalProfiler.clear();
    refreshProfiler();
  };

  return (
    <article
      data-testid="performance-profiler-card"
      aria-label="Client Latency and Request Deduplication Profiler"
      className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 backdrop-blur-sm space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
            Client-Side Performance & Deduplication
            <span className="rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2 py-0.5 text-[11px] font-mono">
              In-Flight Coalescing
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time latency metrics, waterfall elimination, and request deduplication telemetry
          </p>
        </div>

        <button
          type="button"
          onClick={handleClear}
          className="self-start sm:self-center text-xs text-slate-400 hover:text-slate-200 transition"
        >
          Reset Samples
        </button>
      </div>

      {/* Summary KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-3">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">
            Avg Latency
          </span>
          <span className="text-xl font-bold font-mono text-slate-200 mt-1 block">
            {summary.averageLatencyMs} ms
          </span>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-3">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">
            P95 Latency
          </span>
          <span className="text-xl font-bold font-mono text-amber-400 mt-1 block">
            {summary.p95LatencyMs} ms
          </span>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-3">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">
            Deduplicated
          </span>
          <span className="text-xl font-bold font-mono text-emerald-400 mt-1 block">
            {summary.deduplicatedCount} reqs
          </span>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-3">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider block">
            Samples Logged
          </span>
          <span className="text-xl font-bold font-mono text-sky-400 mt-1 block">
            {summary.sampleCount}
          </span>
        </div>
      </div>

      {/* Recent Request Trace Table */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          Recent In-Flight & Cache Traces
        </h3>

        {samples.length === 0 ? (
          <div className="rounded-lg border border-slate-800/60 bg-slate-950/30 p-4 text-center text-xs text-slate-500">
            No API request traces captured yet. Navigate through views to observe real-time latency samples.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-3 py-2">Method</th>
                  <th className="px-3 py-2">Endpoint</th>
                  <th className="px-3 py-2">Duration</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 bg-slate-900/40">
                {samples.slice(0, 6).map((sample) => (
                  <tr key={sample.id} className="hover:bg-slate-800/30 transition">
                    <td className="px-3 py-2 font-mono text-[11px] font-medium text-slate-400">
                      {sample.method}
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-200 truncate max-w-xs">
                      {sample.path}
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-300">
                      <span className={sample.durationMs > 200 ? 'text-amber-400' : 'text-emerald-400'}>
                        {sample.durationMs} ms
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-mono font-medium ${
                          sample.statusCode >= 200 && sample.statusCode < 300
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : sample.statusCode === 429
                            ? 'bg-rose-500/10 text-rose-400'
                            : 'bg-amber-500/10 text-amber-400'
                        }`}
                      >
                        {sample.statusCode}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </article>
  );
}

