'use client';

import { use, useState, useEffect, useMemo } from 'react';
import { ApiClient, ProblemDetailsClientError } from '../../../lib/api-client.ts';
import type { IncidentDetail, UserRole } from '../../../lib/contracts.ts';
import { SeverityBadge, StatusBadge } from '../../../components/ui/Badge.tsx';
import { FixturePill } from '../../../components/ui/FixturePill.tsx';
import { ActionGateButton } from '../../../components/remediation/ActionGateButton.tsx';

// Pre-seeded detail fixture for offline or waking instances
const FALLBACK_DETAIL_FIXTURE: IncidentDetail = {
  id: '550e8400-e29b-41d4-a716-446655440001',
  incidentNumber: 'INC-0001',
  title: 'Redis Cache Exhaustion & Elevated P99 Latency',
  description: 'Sudden spike in eviction rate on redis-master. Latency on /api/v1/checkout exceeded 1200ms.',
  severity: 'critical',
  status: 'investigating',
  environment: 'production',
  serviceName: 'checkout-api',
  isFixture: true,
  version: 1,
  rootCauseHypothesis: 'Redis maxmemory-policy is set to noeviction; memory fragmentation ratio reached 1.84 causing cache writes to block.',
  evidence: [
    { type: 'metric', name: 'redis_used_memory_bytes', value: '1.98GB / 2.0GB (99%)' },
    { type: 'log', name: 'redis-server.log', value: 'OOM command not allowed when used memory > maxmemory' },
    { type: 'trace', name: 'checkout-api-span', value: 'HTTP 500 downstream failure during cache write' },
  ],
  createdAt: '2026-10-28T14:00:00Z',
  updatedAt: '2026-10-28T14:05:00Z',
};

interface IncidentPageProps {
  params: Promise<{ id: string }>;
}

export default function IncidentDetailPage({ params }: IncidentPageProps) {
  const resolvedParams = use(params);
  const incidentId = resolvedParams.id;

  const [incident, setIncident] = useState<IncidentDetail | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [activeRole, setActiveRole] = useState<UserRole>('viewer');

  const apiClient = useMemo(() => new ApiClient(), []);

  const fetchIncident = async () => {
    setIsLoading(true);
    setConflictError(null);
    try {
      const data = await apiClient.getIncidentById(incidentId);
      setIncident(data);
    } catch {
      // Graceful fallback for offline demo instance
      setIncident(FALLBACK_DETAIL_FIXTURE);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchIncident();
  }, [incidentId]);

  // Handle Optimistic Concurrency Update
  const handleUpdate = async (staleVersion = false) => {
    if (!incident) return;
    setConflictError(null);
    setActionSuccess(null);

    // Stale version simulation deliberately passes version: 0 to trigger HTTP 409 Conflict
    const versionToSend = staleVersion ? 0 : incident.version;

    try {
      const updated = await apiClient.updateIncident(
        incident.id,
        {
          version: versionToSend,
          status: 'mitigated',
          title: incident.title,
        },
        activeRole
      );
      setIncident(updated);
      setActionSuccess('Incident status successfully updated to "mitigated" (version incremented).');
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.isConflict) {
        setConflictError(
          `Optimistic Concurrency Conflict (HTTP 409): Record has been modified by another process. Client version ${versionToSend} does not match database version.`
        );
      } else {
        setConflictError(err instanceof Error ? err.message : 'Update failed');
      }
    }
  };

  if (isLoading && !incident) {
    return (
      <div className="p-16 text-center space-y-3">
        <div className="w-8 h-8 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm font-mono text-[var(--text-muted)]">Loading incident details...</p>
      </div>
    );
  }

  if (!incident) {
    return (
      <div className="p-8 text-center space-y-3 border border-[var(--border-subtle)] bg-[var(--surface-surface)] rounded-lg">
        <p className="text-base font-semibold text-[var(--text-primary)]">Incident not found</p>
        <a href="/incidents" className="text-xs text-[var(--accent-primary)] hover:underline">
          ← Return to Incidents Grid
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Navigation Breadcrumb */}
      <div>
        <a
          href="/incidents"
          className="inline-flex items-center gap-1 text-xs font-mono text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)] rounded px-1"
        >
          ← Back to Incident Grid
        </a>
      </div>

      {/* Incident Header Card */}
      <div className="border border-[var(--border-subtle)] bg-[var(--surface-surface)] rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-[var(--text-muted)]">{incident.incidentNumber}</span>
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
            <FixturePill isFixture={incident.isFixture} />
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-secondary)]">
            <span className="border border-[var(--border-strong)] bg-[var(--surface-raised)] px-2 py-0.5 rounded">
              Version: <strong className="text-[var(--text-primary)]">v{incident.version}</strong>
            </span>
            <span className="border border-[var(--border-strong)] bg-[var(--surface-raised)] px-2 py-0.5 rounded">
              Env: <strong className="text-[var(--text-primary)]">{incident.environment}</strong>
            </span>
          </div>
        </div>

        <h1 className="text-xl font-bold text-[var(--text-primary)]">{incident.title}</h1>
        <p className="text-sm text-[var(--text-secondary)]">{incident.description}</p>
      </div>

      {/* Optimistic Concurrency Conflict Banner (HTTP 409 Interception) */}
      {conflictError && (
        <div
          role="alert"
          aria-live="assertive"
          className="border border-[var(--severity-critical)]/40 bg-[var(--severity-critical)]/10 rounded-lg p-4 space-y-3"
        >
          <div className="flex items-start gap-3">
            <span className="text-[var(--severity-critical)] font-bold text-lg" aria-hidden="true">⚠</span>
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-[var(--severity-critical)]">
                Optimistic Concurrency Conflict Detected
              </h2>
              <p className="text-xs text-[var(--text-primary)] font-mono">{conflictError}</p>
            </div>
          </div>
          <div className="pl-7">
            <button
              type="button"
              onClick={fetchIncident}
              className="px-3 py-1.5 rounded text-xs font-mono font-medium bg-[var(--severity-critical)] text-white hover:bg-[var(--severity-critical)]/90 transition-colors focus:outline-none focus:ring-2 focus:ring-white"
            >
              ↻ Reload Latest Record from Database
            </button>
          </div>
        </div>
      )}

      {/* Action Success Banner */}
      {actionSuccess && (
        <div
          role="status"
          aria-live="polite"
          className="border border-[var(--status-resolved)]/40 bg-[var(--status-resolved)]/10 rounded-lg p-4 text-xs text-[var(--status-resolved)] font-mono"
        >
          ✓ {actionSuccess}
        </div>
      )}

      {/* Investigation Details & Evidence Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Root Cause Hypothesis */}
        <section aria-labelledby="hypothesis-heading" className="border border-[var(--border-subtle)] bg-[var(--surface-surface)] rounded-lg p-5 space-y-3">
          <h2 id="hypothesis-heading" className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--status-investigating)]" aria-hidden="true" />
            AI Root Cause Hypothesis
          </h2>
          <div className="p-3 rounded bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed">
            {incident.rootCauseHypothesis || 'Automated triage hypothesis pending synthesis...'}
          </div>
        </section>

        {/* Telemetry Evidence */}
        <section aria-labelledby="evidence-heading" className="border border-[var(--border-subtle)] bg-[var(--surface-surface)] rounded-lg p-5 space-y-3">
          <h2 id="evidence-heading" className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)]" aria-hidden="true" />
            Bounded Telemetry Evidence
          </h2>
          <div className="space-y-2">
            {incident.evidence?.map((item, index) => (
              <div
                key={index}
                className="p-2.5 rounded bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-xs font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-1"
              >
                <span className="text-[var(--accent-primary)] font-semibold uppercase text-[10px]">
                  [{item.type}] {item.name}
                </span>
                <span className="text-[var(--text-primary)]">{item.value}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Concurrency Verification & Role-Gated Remediation Console */}
      <section aria-labelledby="remediation-heading" className="border border-[var(--border-subtle)] bg-[var(--surface-surface)] rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h2 id="remediation-heading" className="text-base font-semibold text-[var(--text-primary)]">
              Simulated Remediation & Concurrency Controls
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Verify optimistic locking conflict recovery and role-based action gating.
            </p>
          </div>

          {/* Role Switcher for Testing */}
          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="role-select" className="text-[var(--text-muted)] font-mono">Simulate Role:</label>
            <select
              id="role-select"
              value={activeRole}
              onChange={(e) => setActiveRole(e.target.value as UserRole)}
              className="px-2 py-1 rounded bg-[var(--surface-base)] border border-[var(--border-strong)] text-[var(--text-primary)] font-mono text-xs focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)]"
            >
              <option value="viewer">viewer (Public Read-Only)</option>
              <option value="operator">operator (Remediation Allowed)</option>
              <option value="lead">lead (Full Control)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Action 1: Role-Gated Remediation Execution */}
          <div className="p-4 rounded border border-[var(--border-subtle)] bg-[var(--surface-raised)] space-y-3">
            <div className="text-xs font-semibold text-[var(--text-primary)]">Remediation Action Gate</div>
            <p className="text-xs text-[var(--text-muted)]">
              Actions in public portfolio are strictly simulated. Viewer roles are disabled by contract.
            </p>
            <div>
              <ActionGateButton
                role={activeRole}
                actionLabel="Simulate Redis Memory Flush"
                onExecute={() => handleUpdate(false)}
              >
                Simulate Remediation Action
              </ActionGateButton>
            </div>
          </div>

          {/* Action 2: Optimistic Locking 409 Demonstration */}
          <div className="p-4 rounded border border-[var(--border-subtle)] bg-[var(--surface-raised)] space-y-3">
            <div className="text-xs font-semibold text-[var(--text-primary)]">Optimistic Locking Test</div>
            <p className="text-xs text-[var(--text-muted)]">
              Simulate an out-of-order write with stale version 0 to trigger an HTTP 409 Conflict.
            </p>
            <div>
              <button
                type="button"
                onClick={() => handleUpdate(true)}
                className="px-3.5 py-2 rounded text-xs font-mono font-medium bg-[var(--surface-base)] border border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--severity-critical)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--severity-critical)]"
              >
                Simulate Stale Write (HTTP 409)
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

