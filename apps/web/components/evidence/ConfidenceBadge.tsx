'use client';

/**
 * SentinelOps Source Confidence Badge
 * Traceability: Spec §10, §14, Task 4
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';

export type ConfidenceLevel = 'exact_sha' | 'high' | 'approximate' | 'low';

interface ConfidenceBadgeProps {
  confidence?: ConfidenceLevel | string;
  score?: number;
  showScore?: boolean;
  className?: string;
}

export function ConfidenceBadge({
  confidence = 'exact_sha',
  score,
  showScore = false,
  className = '',
}: ConfidenceBadgeProps) {
  const norm = String(confidence).toLowerCase();

  let badgeStyle = 'bg-emerald-950/80 text-emerald-300 border-emerald-600/70 shadow-[0_0_8px_rgba(16,185,129,0.2)]';
  let label = 'EXACT-SHA';
  let dotColor = 'bg-emerald-400';

  if (norm === 'high') {
    badgeStyle = 'bg-cyan-950/80 text-cyan-300 border-cyan-600/70 shadow-[0_0_8px_rgba(6,182,212,0.2)]';
    label = 'HIGH CONFIDENCE';
    dotColor = 'bg-cyan-400';
  } else if (norm === 'approximate' || norm === 'medium') {
    badgeStyle = 'bg-amber-950/80 text-amber-300 border-amber-600/70';
    label = 'APPROXIMATE';
    dotColor = 'bg-amber-400';
  } else if (norm === 'low') {
    badgeStyle = 'bg-slate-900 text-slate-400 border-slate-700';
    label = 'LOW CONFIDENCE';
    dotColor = 'bg-slate-500';
  }

  return (
    <span
      data-testid="confidence-badge"
      data-confidence={norm}
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-wider uppercase border ${badgeStyle} ${className}`}
      title={`Source Confidence: ${label}${score !== undefined ? ` (${Math.round(score * 100)}%)` : ''}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
      <span>{label}</span>
      {showScore && score !== undefined && (
        <span className="opacity-80">({Math.round(score * 100)}%)</span>
      )}
    </span>
  );
}

