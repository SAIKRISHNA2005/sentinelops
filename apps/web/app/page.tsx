'use client';

/**
 * SentinelOps Command Center & Operational Overview Dashboard
 * Traceability: Spec §6 Feature 10, §14.3, Appendix K, Appendix N.1
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import Link from 'next/link';
import { SeverityBadge, StatusBadge } from '../components/ui/Badge';
import { FixturePill } from '../components/ui/FixturePill';
import {
  TelemetryTrendCard,
  SeverityBreakdownCard,
  DegradedServicesBoard,
  RecentActivityFeed,
} from '../components/dashboard';
import { ScenarioTriggerModal } from '../components/scenarios/ScenarioTriggerModal';
import { useAuth } from '../contexts/AuthContext';

export default function HomePage() {
  const { user } = useAuth();
  const [isTriggerModalOpen, setIsTriggerModalOpen] = useState(false);

  const sampleIncidents = [
    {
      id: '550e8400-e29b-41d4-a716-446655440001',
      incidentNumber: 'INC-0001',
      title: 'Redis Cache Exhaustion & Elevated P99 Latency',
      severity: 'critical' as const,
      status: 'investigating' as const,
      environment: 'production',
      isFixture: true,
      createdAt: '2026-10-28T14:00:00Z',
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440002',
      incidentNumber: 'INC-0002',
      title: 'Upstream Payment Gateway Circuit Breaker Tripped',
      severity: 'high' as const,
      status: 'identified' as const,
      environment: 'production',
      isFixture: true,
      createdAt: '2026-10-28T13:45:00Z',
    },
  ];

  return (
    <main className="space-y-8" role="main" aria-label="Command Center Dashboard">
      {/* Synthetic Data Disclosure Banner */}
      <section
        data-testid="synthetic-data-disclosure"
        className="rounded-lg border border-amber-500/30 bg-amber-950/20 px-4 py-2.5 flex items-center justify-between text-xs text-amber-300"
        aria-label="Synthetic Data Disclosure"
      >
        <div className="flex items-center gap-2">
          <FixturePill label="SYNTHETIC DATA" />
          <span>
            Profile H Demonstration Mode: Operating with pre-seeded synthetic fixtures, deterministic telemetry, and simulated-only actions.
          </span>
        </div>
        <span className="font-mono text-[11px] text-amber-400/80">SIMULATE-ONLY REMEDIATION</span>
      </section>

      {/* Hero / Overview Banner with Trigger Demo Incident Launcher */}
      <section className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 p-8">
        <div className="max-w-3xl space-y-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Autonomous Reliability Engine Active
            </span>
            <FixturePill label="SYNTHETIC SCENARIO" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-100 sm:text-4xl">
            SentinelOps Command Center
          </h1>
          <p className="text-base leading-relaxed text-slate-400">
            Autonomous reliability engineering platform combining bounded LangGraph multi-agent diagnostic loops
            with deterministic, simulated-only remediation guardrails and Appendix K post-incident reporting.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link
              href="/incidents"
              className="inline-flex items-center justify-center rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 shadow"
            >
              Open Incident Triage Queue &rarr;
            </Link>

            {/* Prominent Demo Incident Simulation Launcher */}
            <button
              type="button"
              data-testid="trigger-demo-incident-button"
              onClick={() => setIsTriggerModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-600/70 bg-rose-950/40 px-4 py-2.5 text-sm font-semibold text-rose-200 transition hover:bg-rose-900/60"
            >
              <span className="h-2 w-2 rounded-full bg-rose-400 animate-ping" />
              Trigger Demo Incident Simulation
            </button>

            <Link
              href="/reports"
              className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              Post-Incident Reports
            </Link>
          </div>
        </div>
      </section>

      {/* Core Operational Metrics Row & Opened vs Resolved Visualizer */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Key Operational Metrics">
        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Active Incidents</span>
          <p className="mt-2 text-3xl font-bold tracking-tight text-rose-400">2</p>
          <span className="mt-1 block text-xs text-slate-500">1 investigating, 1 identified</span>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Opened vs Resolved</span>
            <span className="text-[10px] font-mono text-emerald-400">24h Trend</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-slate-100">4</span>
            <span className="text-xs text-slate-400">opened /</span>
            <span className="text-2xl font-bold tracking-tight text-emerald-400">3</span>
            <span className="text-xs text-slate-400">resolved</span>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2.5 overflow-hidden flex">
            <div className="bg-emerald-400 h-full" style={{ width: '75%' }} title="75% resolved" />
            <div className="bg-rose-500 h-full" style={{ width: '25%' }} title="25% active" />
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Remediation Policy</span>
          <p className="mt-2 text-3xl font-bold tracking-tight text-cyan-400">Simulate</p>
          <span className="mt-1 block text-xs text-slate-500">Live cloud mutations locked</span>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Monitored Services</span>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-200">3</p>
          <span className="mt-1 block text-xs text-slate-500">Checkout (Degraded), Inventory, Notify</span>
        </div>
      </section>

      {/* Grid: Severity Breakdown & Monitored Services Status Board */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6" aria-label="Incident Severity and Service Health">
        <SeverityBreakdownCard />
        <DegradedServicesBoard />
      </section>

      {/* Telemetry Trend Card */}
      <section aria-label="Telemetry Trends">
        <TelemetryTrendCard serviceName="checkout-api" initialWindow="1h" />
      </section>

      {/* Recent Activity Feed & Correlation Stream */}
      <section aria-label="Recent Activity">
        <RecentActivityFeed activeInvestigationsCount={1} recentRemediationSuccess={true} />
      </section>

      {/* Recent Incidents Feed */}
      <section className="space-y-4" aria-label="Recent Incident Stream">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-slate-100">Recent Incident Stream</h2>
          <Link href="/incidents" className="text-xs font-semibold text-emerald-400 hover:underline">
            View all incidents &rarr;
          </Link>
        </div>
        <div className="divide-y divide-slate-800 rounded-lg border border-slate-800 bg-slate-900/30">
          {sampleIncidents.map((inc) => (
            <div
              key={inc.id}
              className="flex flex-wrap items-center justify-between gap-4 p-4 transition hover:bg-slate-800/20"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-bold text-emerald-400">{inc.incidentNumber}</span>
                <span className="text-sm font-medium text-slate-200">{inc.title}</span>
                <FixturePill />
              </div>
              <div className="flex items-center gap-3">
                <SeverityBadge severity={inc.severity} />
                <StatusBadge status={inc.status} />
                <Link
                  href={`/incidents/${inc.id}`}
                  className="rounded bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-700"
                >
                  Triage &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Scenario Trigger Modal */}
      <ScenarioTriggerModal
        isOpen={isTriggerModalOpen}
        onClose={() => setIsTriggerModalOpen(false)}
        onScenarioTriggered={() => {
          setIsTriggerModalOpen(false);
        }}
      />
    </main>
  );
}
