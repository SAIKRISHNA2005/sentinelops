'use client';

/**
 * SentinelOps Mission Control Welcome & Demo Access Gateway
 * Traceability: Spec §10, §24.2, WCAG 2.1 AA Compliance
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';
import Link from 'next/link';
import { useAuth } from '../../contexts/AuthContext';
import { FixturePill } from '../ui/FixturePill';
import type { UserRole } from '../../lib/contracts';

interface MissionControlGatewayProps {
  onEnterDashboard: (role: UserRole) => void;
}

export function MissionControlGateway({ onEnterDashboard }: MissionControlGatewayProps) {
  const { switchRole, role: currentRole } = useAuth();

  const handleSelectRole = (role: UserRole) => {
    switchRole(role);
    onEnterDashboard(role);
  };

  return (
    <div className="space-y-10 py-6 max-w-6xl mx-auto">
      {/* Hero Presentation Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-surface)]/90 backdrop-blur-xl p-8 sm:p-12 shadow-2xl">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-[var(--accent-primary)]/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 rounded-full bg-[var(--status-mitigated)]/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-mono font-medium text-emerald-400 border border-emerald-500/20">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              SYSTEM OPERATIONAL • PROFILE H (HOSTED)
            </span>
            <FixturePill label="SYNTHETIC DEMO ENVIRONMENT" />
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[var(--text-primary)] font-mono">
            SENTINEL<span className="text-[var(--accent-primary)]">OPS</span>
          </h1>

          <p className="text-base sm:text-lg leading-relaxed text-[var(--text-secondary)]">
            Autonomous site reliability engineering platform. Correlates production telemetry spikes with
            immutable Git commits, executes bounded multi-agent LangGraph investigations, and enforces
            strictly simulated remediation guardrails with zero cloud expenditure.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-mono text-[var(--text-muted)]">
            <span>• Next.js 15+ App Router</span>
            <span>• NestJS Modular API Container</span>
            <span>• Supabase PostgreSQL & RLS</span>
            <span>• Upstash Redis Cache</span>
          </div>
        </div>
      </section>

      {/* Persona Selection Cards */}
      <section className="space-y-4" aria-label="Select Evaluation Persona">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold font-mono text-[var(--text-primary)]">
              Step 1: Choose Evaluation Persona
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Select an SRE role to explore the console. Role permissions strictly enforce Spec Appendix A boundaries.
            </p>
          </div>
          <span className="text-xs font-mono text-[var(--text-muted)] hidden sm:block">
            Current Active Role: <span className="font-bold text-[var(--accent-primary)]">{currentRole.toUpperCase()}</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Public Viewer */}
          <div className="glass-card-interactive p-6 flex flex-col justify-between relative overflow-hidden group">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded text-[11px] font-mono font-semibold bg-sky-950/60 text-sky-400 border border-sky-800/40">
                  PUBLIC VIEWER
                </span>
                <span className="text-xs text-[var(--text-muted)]">Read-Only</span>
              </div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                External Evaluator / Recruiter
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Explore live incident queues, view correlated telemetry and redacted logs, inspect exact-SHA code windows, and preview simulated recovery.
              </p>
              <ul className="text-xs text-[var(--text-muted)] space-y-1 font-mono pt-2">
                <li className="flex items-center gap-1.5 text-emerald-400">✓ View all incidents & metrics</li>
                <li className="flex items-center gap-1.5 text-emerald-400">✓ Inspect LangGraph hypotheses</li>
                <li className="flex items-center gap-1.5 text-rose-400">✕ Mutating actions protected</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => handleSelectRole('viewer')}
              className="mt-6 w-full py-2.5 px-4 rounded-lg bg-[var(--surface-raised)] hover:bg-[var(--accent-primary)] hover:text-slate-950 font-mono text-xs font-bold text-[var(--text-primary)] transition-all border border-[var(--border-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            >
              Enter as Public Viewer &rarr;
            </button>
          </div>

          {/* Card 2: Incident Responder */}
          <div className="glass-card-interactive p-6 flex flex-col justify-between relative overflow-hidden group border-emerald-500/30">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded text-[11px] font-mono font-semibold bg-emerald-950/60 text-emerald-400 border border-emerald-800/40">
                  INCIDENT RESPONDER
                </span>
                <span className="text-xs text-emerald-400 font-semibold">Interactive SRE</span>
              </div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Incident Commander
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Full triage capabilities: acknowledge alerts, trigger automated LangGraph root-cause analysis, execute simulated runbook actions, and export post-mortems.
              </p>
              <ul className="text-xs text-[var(--text-muted)] space-y-1 font-mono pt-2">
                <li className="flex items-center gap-1.5 text-emerald-400">✓ Acknowledge & transition status</li>
                <li className="flex items-center gap-1.5 text-emerald-400">✓ Trigger multi-agent triage</li>
                <li className="flex items-center gap-1.5 text-emerald-400">✓ Execute simulated runbooks</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => handleSelectRole('responder')}
              className="mt-6 w-full py-2.5 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono text-xs font-bold transition-all shadow-lg focus:outline-none focus:ring-2 focus:ring-emerald-400"
            >
              Enter as Incident Commander &rarr;
            </button>
          </div>

          {/* Card 3: Platform Admin */}
          <div className="glass-card-interactive p-6 flex flex-col justify-between relative overflow-hidden group border-purple-500/30">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded text-[11px] font-mono font-semibold bg-purple-950/60 text-purple-400 border border-purple-800/40">
                  PLATFORM ADMIN
                </span>
                <span className="text-xs text-purple-400 font-semibold">Full Control</span>
              </div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                Site Reliability Lead
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Complete platform governance: inspect provider health (OpenAI, Gemini, Anthropic), monitor durable PostgreSQL job worker queue, and manage roles.
              </p>
              <ul className="text-xs text-[var(--text-muted)] space-y-1 font-mono pt-2">
                <li className="flex items-center gap-1.5 text-emerald-400">✓ Provider router settings</li>
                <li className="flex items-center gap-1.5 text-emerald-400">✓ Durable background worker queue</li>
                <li className="flex items-center gap-1.5 text-emerald-400">✓ User role administration</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => handleSelectRole('admin')}
              className="mt-6 w-full py-2.5 px-4 rounded-lg bg-[var(--surface-raised)] hover:bg-purple-500 hover:text-slate-950 font-mono text-xs font-bold text-[var(--text-primary)] transition-all border border-[var(--border-subtle)] focus:outline-none focus:ring-2 focus:ring-purple-400"
            >
              Enter as Platform Lead &rarr;
            </button>
          </div>
        </div>
      </section>

      {/* Guided 3-Step Walkthrough Flow */}
      <section className="glass-panel p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <h2 className="text-base font-bold font-mono text-[var(--text-primary)]">
            Recommended Walkthrough Sequence
          </h2>
          <span className="text-xs text-[var(--text-muted)] font-mono">ESTIMATED TIME: 3 MINUTES</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <span className="w-6 h-6 rounded-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-xs font-mono font-bold flex items-center justify-center text-[var(--accent-primary)]">
              1
            </span>
            <h4 className="text-sm font-bold text-[var(--text-primary)]">Step 1: Choose Evaluation Persona</h4>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Activate your preferred role above. Responders and Admins unlock simulation controls, while Viewers verify safety boundaries.
            </p>
          </div>

          <div className="space-y-2">
            <span className="w-6 h-6 rounded-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-xs font-mono font-bold flex items-center justify-center text-[var(--accent-primary)]">
              2
            </span>
            <h4 className="text-sm font-bold text-[var(--text-primary)]">Step 2: Trigger Failure Scenario</h4>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Use the Interactive Chaos Dock to inject synthetic incidents (e.g. Connection Pool Exhaustion) and watch real-time telemetry spike.
            </p>
          </div>

          <div className="space-y-2">
            <span className="w-6 h-6 rounded-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-xs font-mono font-bold flex items-center justify-center text-[var(--accent-primary)]">
              3
            </span>
            <h4 className="text-sm font-bold text-[var(--text-primary)]">Step 3: Investigate & Remediate</h4>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Open the Incident detail view. Inspect the LangGraph hypotheses, examine the exact-SHA code diff, and execute the simulated dry-run rollback.
            </p>
          </div>
        </div>
      </section>

      {/* Alternative Credentials Login Link */}
      <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] pt-2">
        <span>Already familiar with SentinelOps?</span>
        <Link
          href="/login"
          className="text-[var(--accent-primary)] hover:underline flex items-center gap-1"
        >
          Open Traditional Authentication Page &rarr;
        </Link>
      </div>
    </div>
  );
}

