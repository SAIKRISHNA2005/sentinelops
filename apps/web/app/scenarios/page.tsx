'use client';

/**
 * SentinelOps Interactive Resilience & Chaos Engineering Lab
 * Traceability: Spec §6 Feature 6, §10, Appendix D, Appendix N.1
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import Link from 'next/link';
import { Breadcrumbs } from '../../components/navigation/Breadcrumbs';
import { FixturePill } from '../../components/ui/FixturePill';
import { InteractiveChaosDock } from '../../components/scenarios/InteractiveChaosDock';
import { DemoResetModal } from '../../components/scenarios/DemoResetModal';
import { useAuth } from '../../contexts/AuthContext';

export default function ScenariosPage() {
  const { user, role } = useAuth();
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  return (
    <main className="space-y-8" role="main" aria-label="Interactive Chaos Engineering Lab">
      {/* Top Header & Breadcrumbs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <Breadcrumbs items={[{ label: 'RESILIENCE & CHAOS LAB', active: true }]} />
        <div className="flex items-center gap-3">
          <FixturePill label="SYNTHETIC FAILURE LAB" />
          {role === 'admin' && (
            <button
              type="button"
              onClick={() => setIsResetModalOpen(true)}
              className="text-xs font-mono text-rose-400 hover:text-rose-300 border border-rose-500/30 px-2.5 py-1 rounded bg-rose-950/20 hover:bg-rose-950/40 transition-colors"
            >
              ↺ Reset Lab State
            </button>
          )}
        </div>
      </div>

      {/* Lab Explanation Banner */}
      <section className="glass-panel p-6 sm:p-8 space-y-4 relative overflow-hidden">
        <div className="max-w-3xl space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <span>⚡</span>
            <span>ACTIVE RESILIENCE TESTING ENVIRONMENT</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold font-mono tracking-tight text-[var(--text-primary)]">
            Interactive Chaos & Fault Injection Dock
          </h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Test the platform&apos;s autonomous reliability loop without waiting for organic production failures.
            Select a synthetic failure scenario below to trigger telemetry anomalies, observe automated LangGraph
            investigation, and evaluate simulated runbook execution.
          </p>
        </div>

        {/* Quick Instructions / Flow Indicator */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[var(--border-subtle)]">
          <div className="flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-xs font-mono font-bold flex items-center justify-center text-[var(--accent-primary)] shrink-0">
              1
            </span>
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-[var(--text-primary)]">Select Scenario</h4>
              <p className="text-[11px] text-[var(--text-muted)]">
                Choose between connection exhaustion, circuit breaker trip, or cache stampede.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-xs font-mono font-bold flex items-center justify-center text-[var(--accent-primary)] shrink-0">
              2
            </span>
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-[var(--text-primary)]">Inspect Telemetry</h4>
              <p className="text-[11px] text-[var(--text-muted)]">
                Review the simulated error rate spike, P99 latency degradation, and resource saturation.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="w-6 h-6 rounded-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-xs font-mono font-bold flex items-center justify-center text-[var(--accent-primary)] shrink-0">
              3
            </span>
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-[var(--text-primary)]">Remediate in War Room</h4>
              <p className="text-[11px] text-[var(--text-muted)]">
                Click through to the incident detail view to examine the AI hypotheses and execute simulated rollback.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* The Core Interactive Chaos Dock Component */}
      <InteractiveChaosDock />

      {/* Cross-Link to Incidents and Runbooks */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-sunken)] text-xs font-mono">
        <div className="flex items-center gap-2 text-[var(--text-muted)]">
          <span className="text-emerald-400">✓</span>
          <span>All synthetic chaos events execute strictly in <strong className="text-[var(--text-primary)]">simulate</strong> mode. No live cloud mutations are permitted.</span>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/incidents"
            className="text-[var(--accent-primary)] hover:underline flex items-center gap-1"
          >
            View Incidents Queue &rarr;
          </Link>
          <Link
            href="/runbooks"
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline flex items-center gap-1"
          >
            Explore Runbook Catalog &rarr;
          </Link>
        </div>
      </div>

      {/* Reset Modal */}
      <DemoResetModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
      />
    </main>
  );
}

