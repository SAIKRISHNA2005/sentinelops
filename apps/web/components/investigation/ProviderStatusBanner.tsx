'use client';

/**
 * Sanitized AI Provider Health & Circuit Breaker Status View
 * Traceability: Spec §11.1, §15, Task 4
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import type { ProviderConfigStatus } from '../../lib/contracts';

export interface ProviderStatusBannerProps {
  providers?: ProviderConfigStatus[];
}

export function ProviderStatusBanner({ providers = [] }: ProviderStatusBannerProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      data-testid="provider-status-banner"
      className="rounded-lg border border-slate-800 bg-slate-900/40 p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300">
            AI Provider Router & Governance
          </span>
          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-400">
            {providers.length} Registered
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="text-xs font-mono text-emerald-400 hover:text-emerald-300 underline transition-colors"
        >
          {isOpen ? 'Hide Provider Health ▲' : 'Inspect Health & Cooldowns ▼'}
        </button>
      </div>

      {isOpen && (
        <div className="space-y-3 pt-2 border-t border-slate-800/80">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {providers.map((p) => {
              const isHealthy = p.healthy;
              let badgeColor = 'bg-emerald-950 text-emerald-300 border-emerald-700/60';
              let statusText = 'HEALTHY';

              if (p.status === 'disabled') {
                badgeColor = 'bg-slate-900 text-slate-400 border-slate-700';
                statusText = 'DISABLED';
              } else if (!isHealthy) {
                badgeColor = 'bg-amber-950 text-amber-300 border-amber-700/60';
                statusText = 'CIRCUIT BREAKER COOLDOWN';
              }

              return (
                <div
                  key={p.id}
                  data-testid={`provider-card-${p.id}`}
                  className="rounded border border-slate-800 bg-slate-950/60 p-3 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-200">{p.name}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase border ${badgeColor}`}>
                      {statusText}
                    </span>
                  </div>

                  <div className="space-y-1 font-mono text-[11px] text-slate-400">
                    <div>Model: <strong className="text-slate-300">{p.modelId}</strong></div>
                    <div>Failures: <strong className="text-slate-300">{p.failureCount}</strong></div>
                    {p.lastSuccessAt && (
                      <div className="text-[10px] text-slate-500">
                        Last Success: {new Date(p.lastSuccessAt).toLocaleTimeString()}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-[10px] font-mono text-slate-500 italic">
            🛡️ Security Invariant: Model keys and secrets are masked server-side. Zero credentials exposed to browser client.
          </p>
        </div>
      )}
    </div>
  );
}

