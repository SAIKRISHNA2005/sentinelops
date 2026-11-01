'use client';

/**
 * Real-Time Incident Command Grid View
 * Traceability: Spec §6, §10, Appendix B.1 Lifecycle State Machine
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { ApiClient } from '../../lib/api-client';
import type { IncidentSummary, IncidentSeverity, IncidentStatus } from '../../lib/contracts';
import { SeverityBadge, StatusBadge } from '../../components/ui/Badge';
import { FixturePill } from '../../components/ui/FixturePill';
import { Breadcrumbs } from '../../components/navigation/Breadcrumbs';
import { ScenarioTriggerModal } from '../../components/scenarios/ScenarioTriggerModal';

// Fallback fixtures matching the contract when backend is in cold-start
const FALLBACK_FIXTURES: IncidentSummary[] = [
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    incidentNumber: 'INC-0001',
    title: 'Redis Cache Exhaustion & Elevated P99 Latency',
    severity: 'critical',
    status: 'investigating',
    environment: 'production',
    serviceName: 'checkout-service',
    assigneeName: 'SRE On-Call',
    detectedAt: '2026-10-28T14:00:00Z',
    isFixture: true,
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440002',
    incidentNumber: 'INC-0002',
    title: 'Upstream Payment Gateway Circuit Breaker Tripped',
    severity: 'high',
    status: 'identified',
    environment: 'production',
    serviceName: 'checkout-service',
    assigneeName: 'Payment PSP Team',
    detectedAt: '2026-10-28T13:45:00Z',
    isFixture: true,
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440003',
    incidentNumber: 'INC-0003',
    title: 'Inventory Database Replica Lag Exceeding Threshold',
    severity: 'medium',
    status: 'open',
    environment: 'production',
    serviceName: 'inventory-service',
    detectedAt: '2026-10-28T13:10:00Z',
    isFixture: true,
  },
];

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<IncidentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isScenarioModalOpen, setIsScenarioModalOpen] = useState(false);

  const apiClient = useMemo(() => new ApiClient(), []);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    apiClient
      .getIncidents()
      .then((data) => {
        if (isMounted) {
          setIncidents(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.warn('Backend unavailable, rendering resilient fixtures:', err);
        if (isMounted) {
          setIncidents(FALLBACK_FIXTURES);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [apiClient]);

  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      const matchesSeverity = severityFilter === 'all' || inc.severity === severityFilter;
      const matchesStatus = statusFilter === 'all' || inc.status === statusFilter;
      const matchesSearch =
        !searchQuery.trim() ||
        inc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        inc.incidentNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (inc.serviceName && inc.serviceName.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesSeverity && matchesStatus && matchesSearch;
    });
  }, [incidents, severityFilter, statusFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb */}
      <Breadcrumbs items={[{ label: 'INCIDENT TRIAGE QUEUE', active: true }]} />

      {/* Page Header */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">Incident Triage Queue</h1>
          <p className="text-sm text-slate-400">
            Real-time feed of ingested alerts, legal lifecycle state transitions, responder assignments, and simulated remediation proposals.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => setIsScenarioModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-500/40 bg-amber-950/20 text-amber-200 hover:bg-amber-950/40 text-xs font-semibold transition-all shadow-sm"
          >
            <span className="text-amber-400">⚡</span>
            <span>Trigger Demo Incident</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-800 bg-slate-900/60 p-4">
        {/* Severity Filter */}
        <div className="flex items-center gap-2">
          <label htmlFor="severity-filter" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Severity:
          </label>
          <select
            id="severity-filter"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        {/* Status Filter (Spec Appendix B.1 6-state machine) */}
        <div className="flex items-center gap-2">
          <label htmlFor="status-filter" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Status:
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="investigating">Investigating</option>
            <option value="identified">Identified</option>
            <option value="mitigating">Mitigating</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>

        {/* Search Input */}
        <div className="flex-1 min-w-[200px]">
          <input
            type="text"
            placeholder="Search incident number, title, or service..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="ml-auto text-xs text-slate-400">
          Showing <span className="font-semibold text-slate-200">{filteredIncidents.length}</span> active incidents
        </div>
      </div>

      {/* Incident List Table */}
      {loading ? (
        <div className="flex h-48 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/20">
          <div className="flex items-center gap-3 text-slate-400">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
            <span>Syncing telemetry stream...</span>
          </div>
        </div>
      ) : filteredIncidents.length === 0 ? (
        <div className="rounded-lg border border-slate-800 bg-slate-900/20 p-8 text-center text-slate-400">
          <p>No incidents matching the active filter criteria.</p>
          {(severityFilter !== 'all' || statusFilter !== 'all' || searchQuery) && (
            <button
              onClick={() => {
                setSeverityFilter('all');
                setStatusFilter('all');
                setSearchQuery('');
              }}
              className="mt-3 px-3 py-1 text-xs font-semibold rounded bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-800 bg-slate-900/40">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-900/80 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-6 py-3">Incident Number</th>
                <th className="px-6 py-3">Title & Summary</th>
                <th className="px-6 py-3">Severity</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Assignee</th>
                <th className="px-6 py-3">Environment</th>
                <th className="px-6 py-3">Origin / Time</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 font-mono text-xs">
              {filteredIncidents.map((incident) => (
                <tr key={incident.id} className="transition hover:bg-slate-800/40">
                  <td className="px-6 py-4 font-bold text-emerald-400">{incident.incidentNumber}</td>
                  <td className="max-w-md px-6 py-4 font-sans text-sm font-medium text-slate-200">
                    <div className="flex items-center gap-2">
                      <Link href={`/incidents/${incident.id}`} className="hover:text-emerald-400 hover:underline">
                        {incident.title}
                      </Link>
                      {incident.isFixture && <FixturePill />}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <SeverityBadge severity={incident.severity as IncidentSeverity} />
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={incident.status as IncidentStatus} />
                  </td>
                  <td className="px-6 py-4 font-sans text-slate-300">
                    {incident.assigneeName ? (
                      <span className="inline-flex items-center gap-1.5 text-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        {incident.assigneeName}
                      </span>
                    ) : (
                      <span className="text-slate-400 text-xs italic">Unassigned</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-slate-400">{incident.environment}</td>
                  <td className="px-6 py-4 text-slate-400">
                    {new Date(incident.detectedAt || incident.createdAt || Date.now()).toLocaleTimeString()}
                  </td>
                  <td className="px-6 py-4 text-right font-sans">
                    <Link
                      href={`/incidents/${incident.id}`}
                      className="inline-block rounded bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                    >
                      Investigate &rarr;
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ScenarioTriggerModal
        isOpen={isScenarioModalOpen}
        onClose={() => setIsScenarioModalOpen(false)}
        onScenarioTriggered={() => {
          apiClient.getIncidents().then(setIncidents).catch(() => {});
        }}
      />
    </div>
  );
}
