'use client';

import { useState, useEffect, useMemo } from 'react';
import { ApiClient } from '../../lib/api-client.ts';
import type { IncidentSummary, IncidentSeverity, IncidentStatus } from '../../lib/contracts.ts';
import { SeverityBadge, StatusBadge } from '../../components/ui/Badge.tsx';
import { FixturePill } from '../../components/ui/FixturePill.tsx';

// Fallback fixtures matching the contract when backend is in cold-start
const FALLBACK_FIXTURES: IncidentSummary[] = [
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    incidentNumber: 'INC-0001',
    title: 'Redis Cache Exhaustion & Elevated P99 Latency',
    severity: 'critical',
    status: 'investigating',
    environment: 'production',
    isFixture: true,
    version: 1,
    createdAt: '2026-10-28T14:00:00Z',
    updatedAt: '2026-10-28T14:05:00Z',
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440002',
    incidentNumber: 'INC-0002',
    title: 'PostgreSQL Connection Pool Starvation on Checkout API',
    severity: 'high',
    status: 'mitigated',
    environment: 'production',
    isFixture: true,
    version: 2,
    createdAt: '2026-10-28T14:15:00Z',
    updatedAt: '2026-10-28T14:22:00Z',
  },
];

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<IncidentSummary[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [usingFallback, setUsingFallback] = useState<boolean>(false);

  // Filters
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const apiClient = useMemo(() => new ApiClient(), []);

  const loadIncidents = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await apiClient.getIncidents();
      setIncidents(data);
      setUsingFallback(false);
    } catch {
      // Graceful fallback to portfolio fixtures for offline or waking instances
      setIncidents(FALLBACK_FIXTURES);
      setUsingFallback(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadIncidents();
  }, []);

  const filteredIncidents = incidents.filter((inc) => {
    if (severityFilter !== 'all' && inc.severity !== severityFilter) return false;
    if (statusFilter !== 'all' && inc.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchesTitle = inc.title.toLowerCase().includes(q);
      const matchesNumber = inc.incidentNumber.toLowerCase().includes(q);
      return matchesTitle || matchesNumber;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Incident Command Grid
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Real-time telemetry triage stream with optimistic concurrency and synthetic fixture labeling.
          </p>
        </div>

        <button
          type="button"
          onClick={loadIncidents}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-3 py-2 rounded text-xs font-mono font-medium border border-[var(--border-strong)] bg-[var(--surface-raised)] text-[var(--text-primary)] hover:bg-[var(--border-subtle)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
        >
          {isLoading ? (
            <span className="w-3 h-3 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin" />
          ) : (
            <span>↻ Refresh Grid</span>
          )}
        </button>
      </div>

      {/* Fallback Banner if Backend is offline / waking up */}
      {usingFallback && (
        <div
          role="status"
          aria-live="polite"
          className="p-3 rounded border border-[var(--severity-medium)]/30 bg-[var(--severity-medium)]/10 text-xs text-[var(--text-primary)] flex items-center justify-between"
        >
          <span>
            <strong>Offline / Cold-Start Mode:</strong> Displaying cached pre-seeded portfolio fixtures. Live backend synchronizes automatically once ready.
          </span>
          <span className="text-[var(--text-muted)] font-mono text-[10px]">Profile H</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="border border-[var(--border-subtle)] bg-[var(--surface-surface)] rounded-lg p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Search Query */}
          <div>
            <label htmlFor="search-input" className="block text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] mb-1">
              Search Incident
            </label>
            <input
              id="search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="e.g. INC-0001, Redis, Pool..."
              className="w-full px-3 py-2 rounded text-sm bg-[var(--surface-base)] border border-[var(--border-strong)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </div>

          {/* Severity Filter */}
          <div>
            <label htmlFor="severity-filter" className="block text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] mb-1">
              Severity
            </label>
            <select
              id="severity-filter"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="w-full px-3 py-2 rounded text-sm bg-[var(--surface-base)] border border-[var(--border-strong)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label htmlFor="status-filter" className="block text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] mb-1">
              Status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 rounded text-sm bg-[var(--surface-base)] border border-[var(--border-strong)] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            >
              <option value="all">All Statuses</option>
              <option value="investigating">Investigating</option>
              <option value="mitigated">Mitigated</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
        </div>
      </div>

      {/* Incident List Table / Cards */}
      <div className="border border-[var(--border-subtle)] bg-[var(--surface-surface)] rounded-lg overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-[var(--text-muted)] space-y-3">
            <div className="w-8 h-8 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-mono">Querying incident ledger...</p>
          </div>
        ) : filteredIncidents.length === 0 ? (
          <div className="p-12 text-center text-[var(--text-muted)] space-y-2">
            <p className="text-base font-semibold text-[var(--text-primary)]">No incidents found</p>
            <p className="text-xs">Adjust your search parameters or filter options above.</p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {filteredIncidents.map((incident) => (
              <div
                key={incident.id}
                className="p-4 sm:p-5 hover:bg-[var(--surface-raised)] transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
                      {incident.incidentNumber}
                    </span>
                    <SeverityBadge severity={incident.severity} />
                    <StatusBadge status={incident.status} />
                    <FixturePill isFixture={incident.isFixture} />
                    <span className="text-[10px] font-mono text-[var(--text-muted)] border border-[var(--border-subtle)] px-1.5 py-0.5 rounded">
                      v{incident.version}
                    </span>
                  </div>

                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    <a
                      href={`/incidents/${incident.id}`}
                      className="hover:text-[var(--accent-primary)] hover:underline focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)] rounded"
                    >
                      {incident.title}
                    </a>
                  </h2>

                  <div className="text-xs text-[var(--text-muted)] font-mono flex flex-wrap gap-x-4 gap-y-1">
                    <span>Environment: <strong className="text-[var(--text-secondary)]">{incident.environment}</strong></span>
                    <span>Created: {new Date(incident.createdAt).toUTCString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <a
                    href={`/incidents/${incident.id}`}
                    className="inline-flex items-center justify-center px-3.5 py-2 rounded text-xs font-medium bg-[var(--surface-raised)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--border-subtle)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                  >
                    Triage & Remediate →
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

