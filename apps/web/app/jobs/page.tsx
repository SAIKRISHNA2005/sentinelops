'use client';

/**
 * Durable Background Jobs Queue Dashboard View
 * Traceability: Spec Section 7, Section 13, Section 28, ADR-002
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { apiClient } from '../../lib/api-client.ts';
import type { JobRecord, JobStatus, JobType } from '../../lib/contracts.ts';
import { JobStatusBadge } from '../../components/jobs/JobStatusBadge.tsx';
import { JobConsole } from '../../components/jobs/JobConsole.tsx';
import { FALLBACK_JOBS } from '../../lib/job-fixtures.ts';
import { Breadcrumbs } from '../../components/navigation/Breadcrumbs';

export default function JobsPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<JobRecord[]>(FALLBACK_JOBS);
  const [selectedJobId, setSelectedJobId] = useState<string>(FALLBACK_JOBS[0].id);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [isEnqueueModalOpen, setIsEnqueueModalOpen] = useState(false);
  const [newJobType, setNewJobType] = useState<JobType>('telemetry_digest');
  const [newJobPriority, setNewJobPriority] = useState<number>(5);

  const fetchJobs = async () => {
    setIsLoading(true);
    try {
      const list = await apiClient.getJobs();
      setJobs(list);
      if (list.length > 0 && !list.some((j) => j.id === selectedJobId)) {
        setSelectedJobId(list[0].id);
      }
    } catch {
      setJobs(FALLBACK_JOBS);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const filteredJobs = useMemo(() => {
    return jobs.filter((j) => {
      if (statusFilter !== 'all' && j.status !== statusFilter) return false;
      if (typeFilter !== 'all' && j.type !== typeFilter) return false;
      return true;
    });
  }, [jobs, statusFilter, typeFilter]);

  const selectedJob = useMemo(() => {
    return jobs.find((j) => j.id === selectedJobId) || jobs[0] || FALLBACK_JOBS[0];
  }, [jobs, selectedJobId]);

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user.role === 'viewer') return;

    try {
      const created = await apiClient.enqueueJob({
        type: newJobType,
        priority: newJobPriority,
        payload: {
          submittedBy: user.email,
          timestamp: new Date().toISOString(),
        },
      });
      setJobs((prev) => [created, ...prev]);
      setSelectedJobId(created.id);
      setIsEnqueueModalOpen(false);
    } catch (err: unknown) {
      console.error('Failed to enqueue job:', err);
    }
  };

  // Stats Counters
  const counts = useMemo(() => {
    return {
      total: jobs.length,
      queued: jobs.filter((j) => j.status === 'queued').length,
      running: jobs.filter((j) => ['claimed', 'running'].includes(j.status)).length,
      completed: jobs.filter((j) => j.status === 'completed').length,
      failed: jobs.filter((j) => ['failed', 'cancelled'].includes(j.status)).length,
    };
  }, [jobs]);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Breadcrumb */}
      <Breadcrumbs items={[{ label: 'DURABLE JOB QUEUE', active: true }]} />

      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Durable Job Queue & Worker Console
            </h1>
            <span
              className="px-2 py-0.5 rounded text-[10px] font-mono border border-emerald-500/30 text-emerald-300 bg-emerald-950/20"
              title="PostgreSQL transactional queue with SKIP LOCKED (ADR-002)"
            >
              Postgres Authoritative (No BullMQ)
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] max-w-3xl leading-relaxed">
            Transactional task coordination engine powered by PostgreSQL row locks, worker leases, exponential
            retries with randomized jitter, and real-time append-only event streaming.
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={fetchJobs}
            disabled={isLoading}
            className="px-3 py-1.5 text-xs font-medium rounded border border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-surface)] transition-colors"
          >
            {isLoading ? 'Refreshing...' : '↻ Refresh Queue'}
          </button>

          {user.role !== 'viewer' ? (
            <button
              onClick={() => setIsEnqueueModalOpen(true)}
              data-testid="enqueue-job-trigger"
              className="px-3.5 py-1.5 text-xs font-bold rounded bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.3)] transition-colors"
            >
              + Enqueue Job
            </button>
          ) : (
            <span
              className="px-3 py-1.5 text-xs font-medium rounded border border-slate-800 bg-slate-900/60 text-slate-500 cursor-not-allowed"
              title="Viewer role is restricted to read-only access"
            >
              + Enqueue (Operator Only)
            </span>
          )}
        </div>
      </div>

      {/* Stats KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-surface)]/60 p-3 space-y-0.5">
          <span className="text-[10px] uppercase font-mono text-[var(--text-muted)]">Total Jobs</span>
          <p className="text-xl font-bold font-mono text-[var(--text-primary)]">{counts.total}</p>
        </div>
        <div className="rounded-lg border border-amber-800/40 bg-amber-950/10 p-3 space-y-0.5">
          <span className="text-[10px] uppercase font-mono text-amber-300/80">Queued</span>
          <p className="text-xl font-bold font-mono text-amber-300">{counts.queued}</p>
        </div>
        <div className="rounded-lg border border-blue-800/40 bg-blue-950/10 p-3 space-y-0.5">
          <span className="text-[10px] uppercase font-mono text-blue-300/80">Active / Leased</span>
          <p className="text-xl font-bold font-mono text-blue-300">{counts.running}</p>
        </div>
        <div className="rounded-lg border border-emerald-800/40 bg-emerald-950/10 p-3 space-y-0.5">
          <span className="text-[10px] uppercase font-mono text-emerald-300/80">Completed</span>
          <p className="text-xl font-bold font-mono text-emerald-300">{counts.completed}</p>
        </div>
        <div className="rounded-lg border border-rose-800/40 bg-rose-950/10 p-3 space-y-0.5">
          <span className="text-[10px] uppercase font-mono text-rose-300/80">Failed / Cancelled</span>
          <p className="text-xl font-bold font-mono text-rose-300">{counts.failed}</p>
        </div>
      </div>

      {/* Main Split Console Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Job Queue List (5 Cols) */}
        <div className="lg:col-span-5 space-y-3">
          {/* Filters Bar */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-surface)]/60 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase font-mono text-[var(--text-muted)]">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-2 py-1 text-xs text-[var(--text-primary)] focus:outline-none"
              >
                <option value="all">All States</option>
                <option value="queued">Queued</option>
                <option value="claimed">Claimed</option>
                <option value="running">Running</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase font-mono text-[var(--text-muted)]">Type:</span>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-2 py-1 text-xs text-[var(--text-primary)] focus:outline-none"
              >
                <option value="all">All Types</option>
                <option value="investigation">Investigation</option>
                <option value="telemetry_digest">Telemetry Digest</option>
                <option value="remediation_simulation">Remediation Sim</option>
                <option value="report_generation">Report Gen</option>
                <option value="verification">Verification</option>
                <option value="demo_scenario">Scenario</option>
              </select>
            </div>
          </div>

          {/* Job List Items */}
          <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
            {filteredJobs.length === 0 ? (
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-surface)]/40 p-6 text-center text-xs text-[var(--text-muted)] italic">
                No background jobs match selected filters.
              </div>
            ) : (
              filteredJobs.map((j) => {
                const isSelected = j.id === selectedJobId;
                const timeStr = new Date(j.createdAt).toLocaleTimeString();

                return (
                  <button
                    key={j.id}
                    onClick={() => setSelectedJobId(j.id)}
                    className={`w-full text-left rounded-lg border p-3 transition-all space-y-2 ${
                      isSelected
                        ? 'border-emerald-500/60 bg-emerald-950/20 shadow-[0_0_12px_rgba(16,185,129,0.15)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-surface)]/60 hover:bg-[var(--surface-raised)]/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[var(--text-primary)] truncate max-w-[180px]">
                        {j.id}
                      </span>
                      <JobStatusBadge status={j.status} isFixture={j.isFixture} />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                      <span className="font-mono bg-[var(--surface-raised)] px-2 py-0.5 rounded border border-[var(--border-subtle)]">
                        {j.type}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">
                        Attempts: {j.attempts}/{j.maxAttempts} • {timeStr}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Live Job Console (7 Cols) */}
        <div className="lg:col-span-7">
          {selectedJob ? (
            <JobConsole
              key={selectedJob.id}
              initialJob={selectedJob}
              jobId={selectedJob.id}
              userRole={user.role}
              onJobUpdated={(updated) => {
                setJobs((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
              }}
            />
          ) : (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-surface)]/40 p-12 text-center text-xs text-[var(--text-muted)] italic">
              Select a job from the queue to monitor execution.
            </div>
          )}
        </div>
      </div>

      {/* Enqueue Modal */}
      {isEnqueueModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-surface)] p-6 space-y-4 shadow-2xl">
            <h2 className="text-base font-bold text-[var(--text-primary)]">Enqueue Background Task</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Submit a task into the PostgreSQL transactional durable queue with priority scheduling.
            </p>

            <form onSubmit={handleCreateJob} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--text-secondary)] block">Task Type</label>
                <select
                  value={newJobType}
                  onChange={(e) => setNewJobType(e.target.value as JobType)}
                  className="w-full rounded border border-[var(--border-subtle)] bg-[var(--surface-sunken)] p-2 text-xs text-[var(--text-primary)] focus:outline-none"
                >
                  <option value="telemetry_digest">Telemetry Digest (Aggregate metrics/logs)</option>
                  <option value="investigation">Diagnostic Investigation (Incident root cause)</option>
                  <option value="remediation_simulation">Remediation Simulation (Dry-run proposal)</option>
                  <option value="report_generation">Report Generation (Executive export)</option>
                  <option value="verification">Verification (Post-remediation check)</option>
                  <option value="demo_scenario">Demo Scenario (Synthetic cascade)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--text-secondary)] block">Priority Tier</label>
                <select
                  value={newJobPriority}
                  onChange={(e) => setNewJobPriority(parseInt(e.target.value, 10))}
                  className="w-full rounded border border-[var(--border-subtle)] bg-[var(--surface-sunken)] p-2 text-xs text-[var(--text-primary)] focus:outline-none"
                >
                  <option value="1">1 - Critical / Emergency (Highest)</option>
                  <option value="2">2 - High Priority</option>
                  <option value="5">5 - Standard Operational (Normal)</option>
                  <option value="10">10 - Low / Background Digest</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setIsEnqueueModalOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium rounded border border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:bg-[var(--surface-surface)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold rounded bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
                >
                  Enqueue Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

