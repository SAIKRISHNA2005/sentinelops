'use client';

/**
 * SentinelOps Next Recommended Action Guidance Engine
 * Traceability: Spec §10, §24.2, WCAG 2.1 AA Compliance
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';
import type { IncidentStatus } from '../../lib/contracts';

export interface NextActionBannerProps {
  status: IncidentStatus;
  onNavigateTab?: (tab: 'overview' | 'evidence' | 'remediation' | 'runbooks' | 'timeline' | 'report') => void;
  className?: string;
}

export function NextActionBanner({ status, onNavigateTab, className = '' }: NextActionBannerProps) {
  const getActionCopy = () => {
    switch (status) {
      case 'open':
        return {
          title: 'Acknowledge Incident',
          desc: 'Acknowledge alert to take ownership and initiate LangGraph automated root-cause triage.',
          buttonLabel: null,
          targetTab: null,
        };
      case 'acknowledged':
        return {
          title: 'Automated Multi-Agent Triage',
          desc: 'Run LangGraph investigation to correlate log error signatures with metric degradation.',
          buttonLabel: 'Launch Investigation →',
          targetTab: 'evidence' as const,
        };
      case 'investigating':
        return {
          title: 'Review Root-Cause & Code Window',
          desc: 'Inspect exact-SHA source code diff and evaluate automated remediation proposal.',
          buttonLabel: 'Review Remediation Proposal →',
          targetTab: 'remediation' as const,
        };
      case 'identified':
        return {
          title: 'Evaluate Mitigation Plan',
          desc: 'Review simulated dry-run verification and approve deployment rollback.',
          buttonLabel: 'Evaluate Mitigation →',
          targetTab: 'remediation' as const,
        };
      case 'mitigating':
        return {
          title: 'Verify Service Telemetry Recovery',
          desc: 'Confirm 5xx error rate drops below 0.05% and generate incident post-mortem report.',
          buttonLabel: 'Generate Post-Mortem →',
          targetTab: 'report' as const,
        };
      case 'resolved':
        return {
          title: 'Incident Mitigated Successfully',
          desc: 'Telemetry normalized. Export post-mortem documentation for engineering retrospective.',
          buttonLabel: 'Export Post-Mortem Report →',
          targetTab: 'report' as const,
        };
      default:
        return {
          title: 'Investigate Telemetry',
          desc: 'Monitor incoming alerts and logs for correlated anomalies.',
          buttonLabel: null,
          targetTab: null,
        };
    }
  };

  const action = getActionCopy();

  return (
    <div
      role="region"
      aria-label="Next Recommended Action"
      className={`glass-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-l-4 border-l-[var(--accent-primary)] ${className}`}
    >
      <div className="flex items-center gap-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)] animate-pulse shrink-0" aria-hidden="true" />
        <div>
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent-primary)] mr-2">
            Next Recommended Action: {action.title}
          </span>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">{action.desc}</p>
        </div>
      </div>

      {action.buttonLabel && action.targetTab && onNavigateTab && (
        <button
          type="button"
          onClick={() => onNavigateTab(action.targetTab!)}
          className="text-xs font-mono font-bold px-3.5 py-2 rounded-lg bg-[var(--accent-primary)] text-slate-950 hover:bg-sky-400 transition-colors shadow shrink-0 focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
        >
          {action.buttonLabel}
        </button>
      )}
    </div>
  );
}

