import { SeverityBadge, StatusBadge } from '../components/ui/Badge';
import { FixturePill } from '../components/ui/FixturePill';

export default function HomePage() {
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
    <div className="space-y-8">
      {/* Hero / Overview Banner */}
      <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 p-8">
        <div className="max-w-2xl space-y-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Autonomous Reliability Active
            </span>
            <FixturePill label="SYNTHETIC SCENARIO" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-100 sm:text-4xl">
            SentinelOps Command Center
          </h1>
          <p className="text-base leading-relaxed text-slate-400">
            Autonomous reliability engineering platform combining bounded LangGraph investigation agents with
            deterministic, simulated-only remediation guardrails.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <a
              href="/incidents"
              className="inline-flex items-center justify-center rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              Open Incident Triage Queue &rarr;
            </a>
            <a
              href="https://github.com/sentinelops/sentinelops"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              View Repository Architecture
            </a>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Active Incidents</span>
          <p className="mt-2 text-3xl font-bold tracking-tight text-rose-400">1</p>
          <span className="mt-1 block text-xs text-slate-500">1 under active investigation</span>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">MTTD (Mean Detection)</span>
          <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-400">14s</p>
          <span className="mt-1 block text-xs text-slate-500">Synthetic telemetry ingestion</span>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Remediation Policy</span>
          <p className="mt-2 text-3xl font-bold tracking-tight text-cyan-400">Simulate</p>
          <span className="mt-1 block text-xs text-slate-500">Live cloud mutations locked</span>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Services Monitored</span>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-200">3</p>
          <span className="mt-1 block text-xs text-slate-500">Checkout, Inventory, Notify</span>
        </div>
      </div>

      {/* Recent Incidents Feed */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-slate-100">Recent Incident Stream</h2>
          <a href="/incidents" className="text-xs font-semibold text-emerald-400 hover:underline">
            View all incidents &rarr;
          </a>
        </div>
        <div className="divide-y divide-slate-800 rounded-lg border border-slate-800 bg-slate-900/30">
          {sampleIncidents.map((inc) => (
            <div key={inc.id} className="flex flex-wrap items-center justify-between gap-4 p-4 transition hover:bg-slate-800/20">
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-bold text-emerald-400">{inc.incidentNumber}</span>
                <span className="text-sm font-medium text-slate-200">{inc.title}</span>
                <FixturePill />
              </div>
              <div className="flex items-center gap-3">
                <SeverityBadge severity={inc.severity} />
                <StatusBadge status={inc.status} />
                <a
                  href={`/incidents/${inc.id}`}
                  className="rounded bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-700"
                >
                  Triage
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
