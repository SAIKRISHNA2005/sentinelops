/**
 * Operations Console Severity & Status Badges
 * Traceability: Spec §10, WCAG 2.1 AA
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';
import type { IncidentSeverity, IncidentStatus } from '../../lib/contracts.ts';

export function SeverityBadge({ severity }: { severity: IncidentSeverity }) {
  const styles: Record<IncidentSeverity, string> = {
    critical: 'bg-red-950/80 text-red-200 border-red-700/60',
    high: 'bg-orange-950/80 text-orange-200 border-orange-700/60',
    medium: 'bg-amber-950/80 text-amber-200 border-amber-700/60',
    low: 'bg-blue-950/80 text-blue-200 border-blue-700/60',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold uppercase tracking-wider border ${styles[severity]}`}
    >
      {severity}
    </span>
  );
}

export function StatusBadge({ status }: { status: IncidentStatus }) {
  const styles: Record<IncidentStatus, string> = {
    investigating: 'bg-purple-950/80 text-purple-200 border-purple-700/60',
    identified: 'bg-cyan-950/80 text-cyan-200 border-cyan-700/60',
    mitigating: 'bg-amber-950/80 text-amber-200 border-amber-700/60',
    resolved: 'bg-emerald-950/80 text-emerald-200 border-emerald-700/60',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold uppercase tracking-wider border ${styles[status]}`}
    >
      {status}
    </span>
  );
}

