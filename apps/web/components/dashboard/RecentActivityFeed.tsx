'use client';

/**
 * SentinelOps Recent Activity, Correlation Feed & Remediation Outcomes
 * Traceability: Spec Feature 10, §6, §14.3
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';
import Link from 'next/link';

export interface ActivityEvent {
  id: string;
  type: 'alert' | 'deployment' | 'investigation' | 'remediation';
  title: string;
  summary: string;
  timestamp: string;
  service: string;
  badgeLabel: string;
  badgeClass: string;
}

const DEFAULT_ACTIVITIES: ActivityEvent[] = [
  {
    id: 'act-01',
    type: 'alert',
    title: 'CheckoutHigh5xxRate Alert Fired',
    summary: 'Prometheus firing critical 5xx threshold on checkout-api [SYNTHETIC SIGNAL]',
    timestamp: '12:00 UTC',
    service: 'checkout-api',
    badgeLabel: 'ALERT',
    badgeClass: 'bg-rose-950/80 text-rose-300 border-rose-700/60',
  },
  {
    id: 'act-02',
    type: 'deployment',
    title: 'Deployment v1.4.2 Completed',
    summary: 'GitHub App webhook received commit a1b2c3d on checkout-api',
    timestamp: '11:48 UTC',
    service: 'checkout-api',
    badgeLabel: 'DEPLOY',
    badgeClass: 'bg-cyan-950/80 text-cyan-300 border-cyan-700/60',
  },
  {
    id: 'act-03',
    type: 'investigation',
    title: 'Autonomous Investigation Completed',
    summary: 'LangGraph multi-agent diagnostic grounded connection pool exhaustion (92% confidence)',
    timestamp: '12:10 UTC',
    service: 'checkout-api',
    badgeLabel: 'AI AGENT',
    badgeClass: 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60',
  },
  {
    id: 'act-04',
    type: 'remediation',
    title: 'Simulated Restart Executed',
    summary: 'Deterministic restart proposal approved; post-verification verified error rate recovery to 0.8%',
    timestamp: '12:20 UTC',
    service: 'checkout-api',
    badgeLabel: 'REMEDIATION',
    badgeClass: 'bg-purple-950/80 text-purple-300 border-purple-700/60',
  },
];

export function RecentActivityFeed({
  activities = DEFAULT_ACTIVITIES,
  activeInvestigationsCount = 1,
  recentRemediationSuccess = true,
}: {
  activities?: ActivityEvent[];
  activeInvestigationsCount?: number;
  recentRemediationSuccess?: boolean;
}) {
  return (
    <div
      data-testid="recent-activity-feed"
      className="rounded-lg border border-slate-800 bg-slate-900/60 p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
            Recent Activity & Signal Correlations
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time feed of alerts, CI/CD events, AI investigations, and simulated actions.
          </p>
        </div>

        {/* Status Callouts */}
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded bg-emerald-950/60 px-2.5 py-1 text-[11px] font-mono font-medium text-emerald-400 border border-emerald-800/60">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Active Investigations: <strong>{activeInvestigationsCount}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded bg-purple-950/60 px-2.5 py-1 text-[11px] font-mono font-medium text-purple-400 border border-purple-800/60">
            Remediation: <strong>{recentRemediationSuccess ? 'Verified Recovered' : 'Pending'}</strong>
          </span>
        </div>
      </div>

      <div className="space-y-2.5 pt-1">
        {activities.map((act) => (
          <div
            key={act.id}
            className="flex items-start justify-between gap-3 rounded border border-slate-800/80 bg-slate-950/60 p-3 text-xs transition-colors hover:bg-slate-800/20"
          >
            <div className="flex items-start gap-2.5">
              <span
                className={`mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 uppercase border ${act.badgeClass}`}
              >
                {act.badgeLabel}
              </span>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-200">{act.title}</span>
                  <span className="font-mono text-[10px] text-slate-500">[{act.service}]</span>
                </div>
                <p className="text-slate-400 text-[11px]">{act.summary}</p>
              </div>
            </div>
            <span className="font-mono text-[10px] text-slate-500 shrink-0">{act.timestamp}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

