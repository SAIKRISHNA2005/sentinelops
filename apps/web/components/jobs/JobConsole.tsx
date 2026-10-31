'use client';

/**
 * Background Job Execution Console & Streaming Monitor Component
 * Traceability: Spec Section 7, Section 13, Section 28, ADR-002
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { JobRecord, JobEventRecord, UserRole } from '../../lib/contracts.ts';
import { JobStatusBadge } from './JobStatusBadge.tsx';
import { JobProgressStepper } from './JobProgressStepper.tsx';
import { JobEventsTimeline } from './JobEventsTimeline.tsx';
import { JobCancelModal } from './JobCancelModal.tsx';
import { apiClient } from '../../lib/api-client.ts';
import { FALLBACK_JOBS, FALLBACK_JOB_EVENTS } from '../../lib/job-fixtures.ts';

export interface JobConsoleProps {
  initialJob?: JobRecord;
  jobId?: string;
  userRole?: UserRole;
  className?: string;
  onJobUpdated?: (job: JobRecord) => void;
}

export function JobConsole({
  initialJob,
  jobId,
  userRole = 'viewer',
  className = '',
  onJobUpdated,
}: JobConsoleProps) {
  const [job, setJob] = useState<JobRecord>(initialJob || FALLBACK_JOBS[0]);
  const [events, setEvents] = useState<JobEventRecord[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const activeJobId = jobId || job.id;
  const isViewer = userRole === 'viewer';
  const isTerminal = ['completed', 'failed', 'cancelled'].includes(job.status);
  const pollTimerRef = useRef<NodeJS.Timeout | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  // Load initial events and state
  const fetchJobData = useCallback(async () => {
    try {
      const fetchedJob = await apiClient.getJob(activeJobId);
      setJob(fetchedJob);
      if (onJobUpdated) onJobUpdated(fetchedJob);

      const fetchedEvents = await apiClient.getJobEvents(activeJobId);
      setEvents(fetchedEvents);
    } catch {
      // Fallback to offline fixtures
      const fb = FALLBACK_JOBS.find((j) => j.id === activeJobId) || FALLBACK_JOBS[0];
      setJob(fb);
      setEvents(FALLBACK_JOB_EVENTS[activeJobId] || FALLBACK_JOB_EVENTS[fb.id] || []);
    }
  }, [activeJobId, onJobUpdated]);

  // Set up SSE Stream with Polling Fallback
  useEffect(() => {
    fetchJobData();

    // In a browser with EventSource support, attempt SSE connection
    if (typeof window !== 'undefined' && typeof window.EventSource !== 'undefined' && !isTerminal) {
      try {
        const streamUrl = `/api/v1/jobs/${activeJobId}/stream`;
        const es = new EventSource(streamUrl);
        eventSourceRef.current = es;

        es.onopen = () => {
          setIsStreaming(true);
        };

        es.addEventListener('job.status', (e: MessageEvent) => {
          try {
            const data = JSON.parse(e.data);
            setJob((prev) => ({ ...prev, status: data.status, attempts: data.attempts ?? prev.attempts }));
          } catch {
            // Ignore parse errors
          }
        });

        es.onmessage = (e: MessageEvent) => {
          try {
            const ev = JSON.parse(e.data);
            if (ev.sequenceNumber) {
              setEvents((prev) => {
                if (prev.some((item) => item.sequenceNumber === ev.sequenceNumber)) {
                  return prev;
                }
                return [...prev, ev];
              });
            }
          } catch {
            // Ignore parse errors
          }
        };

        es.onerror = () => {
          // Connection dropped or unavailable - switch to polling fallback
          setIsStreaming(false);
          es.close();
          eventSourceRef.current = null;
        };
      } catch {
        setIsStreaming(false);
      }
    }

    // Set up polling fallback every 3s if not streaming or if streaming disconnected
    pollTimerRef.current = setInterval(() => {
      if (!isStreaming) {
        fetchJobData();
      }
    }, 3000);

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [activeJobId, isStreaming, isTerminal, fetchJobData]);

  // Handle manual cancel request
  const handleCancelConfirm = async (reason: string) => {
    setIsCancelling(true);
    setActionError(null);
    try {
      const cancelledJob = await apiClient.cancelJob(job.id, reason);
      setJob(cancelledJob);
      if (onJobUpdated) onJobUpdated(cancelledJob);

      setActionMessage('Job successfully cancelled. Active worker leases have been released.');
      setIsCancelModalOpen(false);
      await fetchJobData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to cancel job';
      setActionError(msg);
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div
      data-testid="job-console-container"
      className={`rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-surface)]/80 p-5 space-y-5 shadow-lg backdrop-blur-sm ${className}`}
    >
      {/* Console Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
              Background Job Console
            </span>
            <span className="text-[10px] font-mono text-[var(--text-muted)] bg-[var(--surface-raised)] px-2 py-0.5 rounded border border-[var(--border-subtle)]">
              {job.type}
            </span>
            <JobStatusBadge status={job.status} isFixture={job.isFixture} />
          </div>
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Job: <span className="font-mono font-normal text-[var(--text-secondary)]">{job.id}</span>
          </h2>
        </div>

        {/* Action Buttons: Refresh & Cancel */}
        <div className="flex items-center gap-2">
          <button
            onClick={fetchJobData}
            className="px-2.5 py-1 text-xs font-medium rounded border border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-surface)] transition-colors"
            title="Refresh job state from API"
          >
            ↻ Refresh
          </button>

          {!isTerminal && (
            <button
              onClick={() => setIsCancelModalOpen(true)}
              data-testid="cancel-job-trigger"
              className={`px-3 py-1 text-xs font-semibold rounded border transition-colors ${
                isViewer
                  ? 'border-slate-800 bg-slate-900/60 text-slate-500 cursor-not-allowed'
                  : 'border-rose-500/40 bg-rose-950/20 text-rose-300 hover:bg-rose-950/40 hover:border-rose-500/70'
              }`}
              title={isViewer ? 'Viewer role is restricted to read-only access' : 'Cancel active job'}
            >
              Cancel Run
            </button>
          )}
        </div>
      </div>

      {/* Notifications */}
      {actionMessage && (
        <div
          role="status"
          className="rounded border border-emerald-500/40 bg-emerald-950/20 p-2.5 text-xs text-emerald-300 flex items-center justify-between"
        >
          <span>{actionMessage}</span>
          <button onClick={() => setActionMessage(null)} className="text-emerald-400 font-mono text-xs ml-2">
            ✕
          </button>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded border border-rose-500/40 bg-rose-950/20 p-2.5 text-xs text-rose-300 flex items-center justify-between"
        >
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)} className="text-rose-400 font-mono text-xs ml-2">
            ✕
          </button>
        </div>
      )}

      {/* Progress Stepper Visualizer */}
      <JobProgressStepper job={job} />

      {/* Append-Only Event Journal Timeline */}
      <JobEventsTimeline events={events} isStreaming={isStreaming} />

      {/* Cancellation Modal */}
      <JobCancelModal
        isOpen={isCancelModalOpen}
        jobId={job.id}
        userRole={userRole}
        isCancelling={isCancelling}
        onConfirm={handleCancelConfirm}
        onClose={() => setIsCancelModalOpen(false)}
      />
    </div>
  );
}

