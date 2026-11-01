'use client';

/**
 * SentinelOps Interactive Chaos & Fault Injector Dock
 * Traceability: Spec §10, §14.3, Appendix N.1 (Demo Scenarios)
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '../../contexts/AuthContext';
import { FixturePill } from '../ui/FixturePill';

export interface ChaosScenario {
  id: string;
  incidentNumber: string;
  title: string;
  service: string;
  severity: 'critical' | 'high' | 'medium';
  impactSummary: string;
  affectedMetric: string;
  delta: string;
}

const CHAOS_SCENARIOS: ChaosScenario[] = [
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    incidentNumber: 'INC-0001',
    title: 'Checkout DB Connection Pool Exhaustion after Deploy v2.4.1',
    service: 'checkout-service',
    severity: 'critical',
    impactSummary: 'Missing client.release() in exception handler leaks connections on cart checkout.',
    affectedMetric: '5xx Error Rate',
    delta: '0.02% → 14.8%',
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440002',
    incidentNumber: 'INC-0002',
    title: 'Upstream Payment Gateway Timeout & Circuit Breaker Tripped',
    service: 'payment-gateway',
    severity: 'high',
    impactSummary: 'Third-party PSP endpoint degraded; consecutive 504 Gateway Timeouts tripped breaker.',
    affectedMetric: 'P99 Latency',
    delta: '120ms → 4,200ms',
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440003',
    incidentNumber: 'INC-0003',
    title: 'Inventory Service Redis Cache Stampede & CPU Saturation',
    service: 'inventory-service',
    severity: 'high',
    impactSummary: 'Hot key TTL expired simultaneously, causing thundering herd against primary replica.',
    affectedMetric: 'Memory Saturation',
    delta: '42% → 94%',
  },
];

export function InteractiveChaosDock() {
  const { user, role } = useAuth();
  const [activeScenario, setActiveScenario] = useState<ChaosScenario | null>(null);
  const [isInjecting, setIsInjecting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleInjectFault = (scenario: ChaosScenario) => {
    setIsInjecting(true);
    setActiveScenario(scenario);
    setToastMessage(null);

    // Simulate real-time injection lifecycle
    setTimeout(() => {
      setIsInjecting(false);
      setToastMessage(
        `[CHAOS INJECTED] Scenario ${scenario.incidentNumber} activated against ${scenario.service}. Telemetry spike recorded!`
      );
    }, 800);
  };

  return (
    <section
      className="glass-panel p-6 sm:p-8 space-y-6 relative overflow-hidden"
      aria-label="Interactive Chaos & Fault Injector"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-ping" />
            <h2 className="text-base sm:text-lg font-bold font-mono text-[var(--text-primary)]">
              Interactive Fault Injector & Scenario Playground
            </h2>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Don't just watch static data. Trigger synthetic production faults and observe live multi-agent triage in real time.
          </p>
        </div>
        <FixturePill label="INTERACTIVE SIMULATION" />
      </div>

      {/* Scenario Selection Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {CHAOS_SCENARIOS.map((sc) => {
          const isSelected = activeScenario?.id === sc.id;
          return (
            <div
              key={sc.id}
              className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                isSelected
                  ? 'border-rose-500/60 bg-rose-950/20 shadow-lg shadow-rose-950/40'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-raised)] hover:border-slate-700'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-rose-400">{sc.incidentNumber}</span>
                  <span
                    className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded ${
                      sc.severity === 'critical'
                        ? 'bg-rose-950 text-rose-300 border border-rose-800'
                        : 'bg-amber-950 text-amber-300 border border-amber-800'
                    }`}
                  >
                    {sc.severity}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)] leading-snug">{sc.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{sc.impactSummary}</p>
                <div className="pt-2 flex items-center justify-between text-xs font-mono">
                  <span className="text-[var(--text-muted)]">{sc.affectedMetric}:</span>
                  <span className="text-rose-400 font-bold">{sc.delta}</span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[var(--border-subtle)]/60 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleInjectFault(sc)}
                  disabled={isInjecting}
                  className={`flex-1 py-1.5 px-3 rounded text-xs font-mono font-bold transition-all ${
                    isSelected
                      ? 'bg-rose-500 text-slate-950 hover:bg-rose-400'
                      : 'bg-[var(--surface-surface)] hover:bg-rose-950/40 text-rose-200 border border-rose-800/40'
                  }`}
                >
                  {isInjecting && isSelected ? 'Injecting Signal...' : isSelected ? 'Re-Inject Fault' : 'Inject This Fault'}
                </button>
                <Link
                  href={`/incidents/${sc.id}`}
                  className="py-1.5 px-3 rounded text-xs font-mono text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--surface-surface)] transition-colors border border-transparent hover:border-[var(--border-subtle)]"
                >
                  View &rarr;
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Toast Confirmation & Next Steps */}
      {toastMessage && (
        <div
          role="status"
          className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-950/30 text-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono"
        >
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{toastMessage}</span>
          </div>
          {activeScenario && (
            <Link
              href={`/incidents/${activeScenario.id}`}
              className="py-1.5 px-4 rounded bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 transition-colors shrink-0 text-center"
            >
              Open Incident {activeScenario.incidentNumber} Workspace &rarr;
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

