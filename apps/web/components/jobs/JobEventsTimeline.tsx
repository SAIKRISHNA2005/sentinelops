'use client';

/**
 * Background Job Append-Only Events Timeline Component
 * Traceability: Spec Section 7, Section 13, Section 28, Appendix O.5
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import type { JobEventRecord, JobEventType } from '../../lib/contracts.ts';

export interface JobEventsTimelineProps {
  events: JobEventRecord[];
  isStreaming?: boolean;
  className?: string;
}

export function JobEventsTimeline({ events, isStreaming = true, className = '' }: JobEventsTimelineProps) {
  const [expandedSeq, setExpandedSeq] = useState<number | null>(null);

  const getEventBadge = (type: JobEventType) => {
    switch (type) {
      case 'job.enqueued':
        return { bg: 'bg-amber-950/40 text-amber-300 border-amber-800/40', label: 'ENQUEUED' };
      case 'job.claimed':
        return { bg: 'bg-indigo-950/40 text-indigo-300 border-indigo-800/40', label: 'CLAIMED' };
      case 'job.heartbeat':
        return { bg: 'bg-cyan-950/40 text-cyan-300 border-cyan-800/40', label: 'HEARTBEAT' };
      case 'job.progress':
        return { bg: 'bg-blue-950/40 text-blue-300 border-blue-800/40', label: 'PROGRESS' };
      case 'job.retried':
        return { bg: 'bg-orange-950/40 text-orange-300 border-orange-800/40', label: 'RETRIED' };
      case 'job.lease_recovered':
        return { bg: 'bg-purple-950/40 text-purple-300 border-purple-800/40', label: 'LEASE RECOVERED' };
      case 'job.completed':
        return { bg: 'bg-emerald-950/40 text-emerald-300 border-emerald-800/40', label: 'COMPLETED' };
      case 'job.failed':
        return { bg: 'bg-rose-950/40 text-rose-300 border-rose-800/40', label: 'FAILED' };
      case 'job.cancelled':
        return { bg: 'bg-slate-800 text-slate-300 border-slate-700', label: 'CANCELLED' };
      default:
        return { bg: 'bg-slate-800 text-slate-300 border-slate-700', label: type };
    }
  };

  const toggleExpand = (seq: number) => {
    setExpandedSeq(expandedSeq === seq ? null : seq);
  };

  return (
    <div
      role="feed"
      aria-label="Job Event Journal"
      className={`rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-surface)]/60 p-4 space-y-3 ${className}`}
    >
      {/* Header Row: Title & Streaming Indicator */}
      <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Append-Only Event Journal
          </span>
          <span className="text-[10px] font-mono text-[var(--text-muted)]">
            ({events.length} event{events.length === 1 ? '' : 's'})
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isStreaming ? (
            <span
              data-testid="sse-status-indicator"
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono border border-emerald-500/30 text-emerald-300 bg-emerald-950/30"
              title="Streaming real-time events via authenticated SSE"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Connected (SSE)</span>
            </span>
          ) : (
            <span
              data-testid="polling-status-indicator"
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono border border-amber-500/30 text-amber-300 bg-amber-950/30"
              title="SSE disconnected; automatically polling every 3 seconds"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              <span>Polling (3s Fallback)</span>
            </span>
          )}
        </div>
      </div>

      {/* Events List */}
      <div className="space-y-2">
        {events.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] italic py-2">No event records generated yet.</p>
        ) : (
          events.map((ev) => {
            const badge = getEventBadge(ev.eventType);
            const isExpanded = expandedSeq === ev.sequenceNumber;
            const timeStr = new Date(ev.createdAt).toLocaleTimeString();

            return (
              <div
                key={ev.id || ev.sequenceNumber}
                className="rounded border border-[var(--border-subtle)] bg-[var(--surface-raised)]/40 p-2.5 text-xs transition-colors hover:bg-[var(--surface-raised)]/70"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[10px] text-[var(--text-muted)] w-6 text-right">
                      #{ev.sequenceNumber}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${badge.bg}`}
                    >
                      {badge.label}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                      {ev.payload?.step ? String(ev.payload.step) : ev.eventType}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">{timeStr}</span>
                    <button
                      onClick={() => toggleExpand(ev.sequenceNumber)}
                      className="text-[10px] font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline"
                    >
                      {isExpanded ? 'Hide' : 'Details'}
                    </button>
                  </div>
                </div>

                {/* Collapsible Details */}
                {isExpanded && ev.payload && (
                  <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)]">
                    <pre className="text-[10px] font-mono text-[var(--text-secondary)] bg-[var(--surface-sunken)] p-2 rounded overflow-x-auto">
                      {JSON.stringify(ev.payload, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

