'use client';

/**
 * SentinelOps Command Center & Operational Overview Dashboard
 * Traceability: Spec §6 Feature 10, §10, §14.3, Appendix K, Appendix N.1
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { SeverityBadge, StatusBadge } from '../components/ui/Badge';
import { FixturePill } from '../components/ui/FixturePill';
import { Breadcrumbs } from '../components/navigation/Breadcrumbs';
import {
  TelemetryTrendCard,
  SeverityBreakdownCard,
  DegradedServicesBoard,
  RecentActivityFeed,
  RateLimitBanner,
  UpstashQuotaCard,
  PerformanceProfilerCard,
} from '../components/dashboard';
import { MissionControlGateway } from '../components/dashboard/MissionControlGateway';
import { InteractiveChaosDock } from '../components/scenarios/InteractiveChaosDock';
import { ScenarioTriggerModal } from '../components/scenarios/ScenarioTriggerModal';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../lib/contracts';

const ONBOARDING_KEY = 'sentinelops_visited_gateway';

export default function HomePage() {
  const { user, role, switchRole } = useAuth();
  const [viewMode, setViewMode] = useState<'gateway' | 'dashboard'>('gateway');
  const [showInlineChaos, setShowInlineChaos] = useState(false);
  const [isTriggerModalOpen, setIsTriggerModalOpen] = useState(false);

  // Check if first-time visitor to offer guided onboarding gateway
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const hasVisited = localStorage.getItem(ONBOARDING_KEY);
        if (hasVisited === 'true') {
          setViewMode('dashboard');
        }
      }
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  const handleEnterDashboard = (selectedRole: UserRole) => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(ONBOARDING_KEY, 'true');
      }
    } catch {
      // Ignore
    }
    setViewMode('dashboard');
  };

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

  if (viewMode === 'gateway') {
    return <MissionControlGateway onEnterDashboard={handleEnterDashboard} />;
  }

  return (
    <main className="space-y-8" role="main" aria-label="Command Center Dashboard">
      {/* Top Breadcrumb & Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <Breadcrumbs items={[{ label: 'OPERATIONAL OVERVIEW', active: true }]} />
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setViewMode('gateway')}
            className="text-xs font-mono text-[var(--accent-primary)] hover:underline flex items-center gap-1"
          >
            ← Show Welcome Gateway & Persona Selector
          </button>
        </div>
      </div>

      {/* Synthetic Data Disclosure Banner */}
      <section
        data-testid="synthetic-data-disclosure"
        className="rounded-xl border border-amber-500/30 bg-amber-950/20 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-300"
        aria-label="Synthetic Data Disclosure"
      >
        <div className="flex items-center gap-2">
          <FixturePill label="SYNTHETIC DEMO" />
          <span>
            Profile H Portfolio Mode: Operating with pre-seeded synthetic fixtures, deterministic telemetry, and simulated-only actions.
          </span>
        </div>
        <span className="font-mono text-[11px] text-amber-400/80">REMEDIATION LOCKED TO SIMULATE</span>
      </section>

      {/* Real-Time Rate Limiting & Cooldown Banner */}
      <RateLimitBanner />

      {/* Hero / Overview Banner with Trigger Demo Incident Launcher */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-surface)]/90 backdrop-blur-xl p-8 sm:p-10 shadow-xl">
        <div className="max-w-3xl space-y-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-mono font-medium text-emerald-400 border border-emerald-500/20">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Autonomous Reliability Engine Active
            </span>
            <FixturePill label="SYNTHETIC SCENARIO" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl font-mono">
            SentinelOps Command Center
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
            Autonomous reliability engineering platform combining bounded LangGraph multi-agent diagnostic loops
            with deterministic, simulated-only remediation guardrails and Appendix K post-incident reporting.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link
              href="/incidents"
              className="inline-flex items-center justify-center rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-mono font-bold text-slate-950 transition hover:bg-sky-400 shadow"
            >
              Open Incident Triage Queue &rarr;
            </Link>

            <button
              type="button"
              data-testid="trigger-demo-incident-button"
              onClick={() => setIsTriggerModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs font-mono font-bold text-rose-200 transition hover:bg-rose-900/50"
            >
              <span className="h-2 w-2 rounded-full bg-rose-400 animate-ping" />
              Scenario Catalog Modal
            </button>
          </div>
        </div>
      </section>

      {/* Active Interactive Chaos & Fault Injector Dock */}
      {/* Interactive Chaos & Fault Injector Lab Teaser */}
      <section className="glass-panel p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-amber-500/20 bg-amber-950/10">
        <div className="space-y-1 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="text-amber-400 text-xs font-mono font-bold">⚡ RESILIENCE LAB</span>
            <span className="text-xs text-[var(--text-muted)]">• 3 Failure Modes Ready</span>
          </div>
          <h2 className="text-base font-bold text-[var(--text-primary)]">Interactive Chaos & Fault Injector</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Inject synthetic incidents (Postgres pool leak, upstream circuit breaker, cache stampede) and observe real-time telemetry spikes and AI investigations.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowInlineChaos(!showInlineChaos)}
            className="px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-raised)] hover:bg-[var(--surface-surface)] text-[var(--text-secondary)] font-mono text-xs transition-colors"
          >
            {showInlineChaos ? 'Hide Inline Dock' : 'Expand Inline'}
          </button>
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono text-xs font-bold transition-all shadow"
          >
            <span>Launch Chaos Lab &rarr;</span>
          </Link>
        </div>
      </section>

      {/* Expandable In-Place Chaos Dock */}
      {showInlineChaos && (
        <section className="space-y-3">
          <InteractiveChaosDock />
        </section>
      )}

      {/* Quick Metrics Bar */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Quick Metrics">
        <div className="glass-panel p-5">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)]">Execution Profile</span>
          <div className="mt-2 flex items-baseline gap-2">
            <p className="text-2xl font-bold font-mono tracking-tight text-emerald-400">Profile H</p>
            <span className="text-xs text-[var(--text-muted)]">Portfolio</span>
          </div>
          <span className="mt-1 block text-xs text-[var(--text-muted)]">Vercel + Render + Supabase + Upstash</span>
        </div>

        <div className="glass-panel p-5">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)]">Active Incidents</span>
          <p className="mt-2 text-2xl font-bold font-mono tracking-tight text-[var(--text-primary)]">1</p>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-amber-400">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            1 critical awaiting review
          </div>
        </div>

        <div className="glass-panel p-5">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)]">Remediation Policy</span>
          <p className="mt-2 text-2xl font-bold font-mono tracking-tight text-cyan-400">Simulate</p>
          <span className="mt-1 block text-xs text-[var(--text-muted)]">Live cloud mutations locked</span>
        </div>

        <div className="glass-panel p-5">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)]">Monitored Services</span>
          <p className="mt-2 text-2xl font-bold font-mono tracking-tight text-[var(--text-primary)]">3</p>
          <span className="mt-1 block text-xs text-[var(--text-muted)]">Checkout (Degraded), Inventory, Notify</span>
        </div>
      </section>

      {/* Navigation Quick Directory to Key SRE Surfaces */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Console Workspaces">
        <Link
          href="/services"
          className="glass-card-interactive p-5 flex flex-col justify-between group"
        >
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-[var(--accent-primary)]">SERVICES</span>
              <span className="text-xs text-emerald-400">3 Online</span>
            </div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Services Catalog</h3>
            <p className="text-xs text-[var(--text-muted)]">Monitored tiers, SLI/SLO budgets, and live health status.</p>
          </div>
          <span className="mt-4 text-xs font-mono text-[var(--accent-primary)] group-hover:underline">Explore Services &rarr;</span>
        </Link>

        <Link
          href="/runbooks"
          className="glass-card-interactive p-5 flex flex-col justify-between group"
        >
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-[var(--accent-primary)]">RUNBOOKS</span>
              <span className="text-xs text-cyan-400">Automated</span>
            </div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Remediation Playbooks</h3>
            <p className="text-xs text-[var(--text-muted)]">Pre-verified rollback, restart, and scaling workflows.</p>
          </div>
          <span className="mt-4 text-xs font-mono text-[var(--accent-primary)] group-hover:underline">View Playbooks &rarr;</span>
        </Link>

        <Link
          href="/reports"
          className="glass-card-interactive p-5 flex flex-col justify-between group"
        >
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-[var(--accent-primary)]">REPORTS</span>
              <span className="text-xs text-purple-400">Exportable</span>
            </div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Post-Mortem Reports</h3>
            <p className="text-xs text-[var(--text-muted)]">One-click incident summary, timeline, and markdown export.</p>
          </div>
          <span className="mt-4 text-xs font-mono text-[var(--accent-primary)] group-hover:underline">Generate Reports &rarr;</span>
        </Link>

        <Link
          href="/jobs"
          className="glass-card-interactive p-5 flex flex-col justify-between group"
        >
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-[var(--accent-primary)]">BACKGROUND JOBS</span>
              <span className="text-xs text-amber-400">Durable</span>
            </div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">PostgreSQL Job Queue</h3>
            <p className="text-xs text-[var(--text-muted)]">Transactional SKIP LOCKED queue with lease recovery.</p>
          </div>
          <span className="mt-4 text-xs font-mono text-[var(--accent-primary)] group-hover:underline">Monitor Queue &rarr;</span>
        </Link>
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

      {/* Caching, Upstash Free Quota & Client Performance Profiler Section */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6" aria-label="Cache and Performance Diagnostics">
        <UpstashQuotaCard />
        <PerformanceProfilerCard />
      </section>

      {/* Recent Activity Feed & Correlation Stream */}
      <section aria-label="Recent Activity">
        <RecentActivityFeed activeInvestigationsCount={1} recentRemediationSuccess={true} />
      </section>

      {/* Recent Incidents Feed */}
      <section className="space-y-4" aria-label="Recent Incident Stream">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold font-mono text-[var(--text-primary)]">Recent Incident Stream</h2>
          <Link href="/incidents" className="text-xs font-mono text-[var(--accent-primary)] hover:underline">
            View all incidents &rarr;
          </Link>
        </div>
        <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-surface)] overflow-hidden">
          {sampleIncidents.map((inc) => (
            <div
              key={inc.id}
              className="flex flex-wrap items-center justify-between gap-4 p-4 transition hover:bg-[var(--surface-raised)]"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-bold text-[var(--accent-primary)]">{inc.incidentNumber}</span>
                <span className="text-sm font-medium text-[var(--text-primary)]">{inc.title}</span>
                <FixturePill />
              </div>
              <div className="flex items-center gap-3">
                <SeverityBadge severity={inc.severity} />
                <StatusBadge status={inc.status} />
                <Link
                  href={`/incidents/${inc.id}`}
                  className="rounded-lg bg-[var(--surface-raised)] px-3 py-1.5 text-xs font-mono font-semibold text-[var(--text-primary)] hover:bg-[var(--accent-primary)] hover:text-slate-950 transition-colors border border-[var(--border-subtle)]"
                >
                  Triage Workspace &rarr;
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
