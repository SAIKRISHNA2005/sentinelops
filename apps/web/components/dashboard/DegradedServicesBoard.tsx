'use client';

/**
 * SentinelOps Monitored Services & Degradation Status Board
 * Traceability: Spec Feature 10, §6, §14.3
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';
import Link from 'next/link';

export interface ServiceHealthItem {
  id: string;
  name: string;
  status: 'healthy' | 'degraded' | 'critical' | 'maintenance';
  p99LatencyMs: number;
  errorRate: number; // percentage
  activeIncidents: number;
  environment: string;
}

const DEFAULT_SERVICES: ServiceHealthItem[] = [
  {
    id: 'svc-checkout',
    name: 'checkout-api',
    status: 'degraded',
    p99LatencyMs: 1420,
    errorRate: 14.2,
    activeIncidents: 1,
    environment: 'production',
  },
  {
    id: 'svc-inventory',
    name: 'inventory-api',
    status: 'healthy',
    p99LatencyMs: 42,
    errorRate: 0.02,
    activeIncidents: 0,
    environment: 'production',
  },
  {
    id: 'svc-notification',
    name: 'notification-worker',
    status: 'healthy',
    p99LatencyMs: 65,
    errorRate: 0.0,
    activeIncidents: 0,
    environment: 'production',
  },
];

export function DegradedServicesBoard({
  services = DEFAULT_SERVICES,
}: {
  services?: ServiceHealthItem[];
}) {
  return (
    <div
      data-testid="degraded-services-board"
      className="rounded-lg border border-slate-800 bg-slate-900/60 p-5 space-y-4"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
            Monitored Services Status Board
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Topology health, latency percentiles, and active incident links.
          </p>
        </div>
        <Link
          href="/services"
          className="text-xs font-semibold text-emerald-400 hover:underline"
        >
          View Topology Map &rarr;
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
        {services.map((svc) => {
          const isDegraded = svc.status === 'degraded' || svc.status === 'critical';
          return (
            <div
              key={svc.id}
              data-testid={`service-card-${svc.name}`}
              className={`rounded border p-3.5 space-y-2.5 transition-colors ${
                isDegraded
                  ? 'border-amber-700/60 bg-amber-950/20'
                  : 'border-slate-800/80 bg-slate-950/60'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      isDegraded ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
                    }`}
                  />
                  <span className="font-mono text-xs font-bold text-slate-100">{svc.name}</span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                    isDegraded
                      ? 'bg-amber-900/40 text-amber-300 border-amber-600/50'
                      : 'bg-emerald-900/40 text-emerald-300 border-emerald-600/50'
                  }`}
                >
                  {svc.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-800/60">
                <div>
                  <span className="text-slate-500 block text-[10px]">P99 Latency</span>
                  <strong className={isDegraded ? 'text-amber-300 font-bold' : 'text-slate-200'}>
                    {svc.p99LatencyMs}ms
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">5xx Error Rate</span>
                  <strong className={isDegraded ? 'text-rose-400 font-bold' : 'text-slate-200'}>
                    {svc.errorRate}%
                  </strong>
                </div>
              </div>

              {svc.activeIncidents > 0 ? (
                <div className="pt-1">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-amber-400 font-medium">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                    {svc.activeIncidents} active incident linked
                  </span>
                </div>
              ) : (
                <div className="pt-1 text-[11px] text-emerald-400/80 font-medium">
                  All SLO health thresholds passing
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

