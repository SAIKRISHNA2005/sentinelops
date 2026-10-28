import { SeverityBadge, StatusBadge } from '../components/ui/Badge.tsx';
import { FixturePill } from '../components/ui/FixturePill.tsx';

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
      title: 'PostgreSQL Connection Pool Starvation on Checkout API',
      severity: 'high' as const,
      status: 'mitigated' as const,
      environment: 'production',
      isFixture: true,
      createdAt: '2026-10-28T14:15:00Z',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Platform Welcome & Status Banner */}
      <div className="border border-[var(--border-subtle)] bg-[var(--surface-surface)] rounded-lg p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              SentinelOps Incident Command Center
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Autonomous observability triage, root cause diagnosis, and simulation-bounded remediation.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/incidents"
              className="inline-flex items-center justify-center px-4 py-2 rounded font-medium text-sm bg-[var(--accent-primary)] text-[var(--surface-base)] hover:bg-[var(--accent-primary)]/90 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--accent-primary)]"
            >
              Open Incident Grid →
            </a>
          </div>
        </div>
      </div>

      {/* KPI & Architecture Ribbon */}
      <section aria-labelledby="kpi-heading" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <h2 id="kpi-heading" className="sr-only">Key Performance Indicators</h2>

        <div className="border border-[var(--border-subtle)] bg-[var(--surface-surface)] rounded-lg p-4">
          <div className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">Active Incidents</div>
          <div className="mt-2 text-3xl font-mono font-bold text-[var(--severity-critical)]">2</div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">1 Critical • 1 High severity</div>
        </div>

        <div className="border border-[var(--border-subtle)] bg-[var(--surface-surface)] rounded-lg p-4">
          <div className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">Mean Time to Triage</div>
          <div className="mt-2 text-3xl font-mono font-bold text-[var(--status-resolved)]">38s</div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">Target: &lt; 90s SLA boundary</div>
        </div>

        <div className="border border-[var(--border-subtle)] bg-[var(--surface-surface)] rounded-lg p-4">
          <div className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">Remediation Mode</div>
          <div className="mt-2 text-2xl font-mono font-bold text-[var(--accent-primary)]">SIMULATED</div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">Live mutation strictly disabled</div>
        </div>

        <div className="border border-[var(--border-subtle)] bg-[var(--surface-surface)] rounded-lg p-4">
          <div className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">Queue Architecture</div>
          <div className="mt-2 text-2xl font-mono font-bold text-[var(--text-primary)]">Postgres SKIP LOCKED</div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">Durable queue (Zero BullMQ)</div>
        </div>
      </section>

      {/* Synthetic Scenario Notice & Incident Stream Preview */}
      <section aria-labelledby="active-incidents-heading" className="border border-[var(--border-subtle)] bg-[var(--surface-surface)] rounded-lg overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div>
            <h2 id="active-incidents-heading" className="text-base font-semibold text-[var(--text-primary)]">
              Active Investigation Stream
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Live synthetic fixtures deployed under Profile H for portfolio demonstration.
            </p>
          </div>
          <a
            href="/incidents"
            className="text-xs font-medium text-[var(--accent-primary)] hover:underline focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)] rounded px-1"
          >
            View all incidents ({sampleIncidents.length})
          </a>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {sampleIncidents.map((inc) => (
            <div key={inc.id} className="p-4 sm:p-5 hover:bg-[var(--surface-raised)] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[var(--text-muted)]">{inc.incidentNumber}</span>
                  <SeverityBadge severity={inc.severity} />
                  <StatusBadge status={inc.status} />
                  <FixturePill isFixture={inc.isFixture} />
                </div>
                <h3 className="text-sm font-medium text-[var(--text-primary)]">
                  <a href={`/incidents/${inc.id}`} className="hover:underline focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)] rounded">
                    {inc.title}
                  </a>
                </h3>
                <div className="text-xs text-[var(--text-muted)] font-mono">
                  Environment: <span className="text-[var(--text-secondary)]">{inc.environment}</span> • Detected: {new Date(inc.createdAt).toUTCString()}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`/incidents/${inc.id}`}
                  className="px-3 py-1.5 rounded text-xs font-medium border border-[var(--border-strong)] bg-[var(--surface-raised)] text-[var(--text-primary)] hover:bg-[var(--border-subtle)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                >
                  Inspect Incident →
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Free Tier Reliability & Architectural Safeguards Card */}
      <section aria-labelledby="safeguards-heading" className="border border-[var(--border-subtle)] bg-[var(--surface-raised)] rounded-lg p-5">
        <h2 id="safeguards-heading" className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)]" aria-hidden="true" />
          Production Engineering Invariants & Guardrails
        </h2>
        <ul className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[var(--text-secondary)]">
          <li className="flex items-start gap-2">
            <span className="text-[var(--accent-primary)] font-mono font-bold">•</span>
            <span><strong>Optimistic Concurrency:</strong> Strict HTTP 409 conflict detection protects against parallel agent write races.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[var(--accent-primary)] font-mono font-bold">•</span>
            <span><strong>Cold-Start Awareness:</strong> Automatic 50-second radar pulse monitors Render free-tier sleep cycles.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[var(--accent-primary)] font-mono font-bold">•</span>
            <span><strong>Zero Secrets:</strong> No sensitive credentials exposed to client bundles (verified by static audit).</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[var(--accent-primary)] font-mono font-bold">•</span>
            <span><strong>Truthful Attribution:</strong> Every pre-seeded demo incident carries an immutable <code>[SYNTHETIC SCENARIO]</code> badge.</span>
          </li>
        </ul>
      </section>
    </div>
  );
}

