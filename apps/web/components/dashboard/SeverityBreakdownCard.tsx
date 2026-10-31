'use client';

/**
 * SentinelOps Severity Breakdown Visualizer
 * Traceability: Spec Feature 10, §6, §14.3
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';
import Link from 'next/link';

export interface SeverityCount {
  level: 'SEV-1' | 'SEV-2' | 'SEV-3' | 'SEV-4';
  title: string;
  count: number;
  badgeClass: string;
  barColor: string;
}

const DEFAULT_SEVERITIES: SeverityCount[] = [
  {
    level: 'SEV-1',
    title: 'Critical Outage',
    count: 1,
    badgeClass: 'bg-rose-950/80 text-rose-300 border-rose-700/60',
    barColor: 'bg-rose-500',
  },
  {
    level: 'SEV-2',
    title: 'High Degradation',
    count: 1,
    badgeClass: 'bg-amber-950/80 text-amber-300 border-amber-700/60',
    barColor: 'bg-amber-500',
  },
  {
    level: 'SEV-3',
    title: 'Medium Latency',
    count: 0,
    badgeClass: 'bg-blue-950/80 text-blue-300 border-blue-700/60',
    barColor: 'bg-blue-500',
  },
  {
    level: 'SEV-4',
    title: 'Low / Informational',
    count: 0,
    badgeClass: 'bg-slate-800 text-slate-300 border-slate-700',
    barColor: 'bg-slate-500',
  },
];

export function SeverityBreakdownCard({
  severities = DEFAULT_SEVERITIES,
}: {
  severities?: SeverityCount[];
}) {
  const total = severities.reduce((acc, curr) => acc + curr.count, 0);

  return (
    <div
      data-testid="severity-breakdown-card"
      className="rounded-lg border border-slate-800 bg-slate-900/60 p-5 space-y-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
            Open Incidents by Severity
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Active distribution across triage severity tiers.
          </p>
        </div>
        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
          Total Active: <strong className="text-slate-100">{total}</strong>
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
        {severities.map((sev) => {
          const pct = total > 0 ? Math.round((sev.count / total) * 100) : 0;
          return (
            <Link
              key={sev.level}
              href={`/incidents?severity=${sev.level.toLowerCase()}`}
              className="group rounded border border-slate-800/80 bg-slate-950/60 p-3 transition-colors hover:border-slate-700 hover:bg-slate-800/30"
            >
              <div className="flex items-center justify-between mb-2">
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border ${sev.badgeClass}`}
                >
                  {sev.level}
                </span>
                <span className="text-lg font-bold font-mono text-slate-100 group-hover:text-emerald-400">
                  {sev.count}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">{sev.title}</p>
              <div className="w-full bg-slate-800/80 h-1.5 rounded-full mt-2 overflow-hidden">
                <div
                  className={`h-full rounded-full ${sev.barColor}`}
                  style={{ width: `${sev.count > 0 ? Math.max(pct, 12) : 0}%` }}
                />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

