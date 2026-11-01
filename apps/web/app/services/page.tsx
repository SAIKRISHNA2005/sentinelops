'use client';

/**
 * Monitored Services Catalog & Health Registry View
 * Traceability: Spec §6, §8, §10, WCAG 2.1 AA Compliance
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { ApiClient, ProblemDetailsClientError } from '../../lib/api-client';
import type { ServiceSummary, ServiceTier } from '../../lib/contracts';
import { TierBadge } from '../../components/ui/Badge';
import { FixturePill } from '../../components/ui/FixturePill';
import { Breadcrumbs } from '../../components/navigation/Breadcrumbs';

const FALLBACK_SERVICES: ServiceSummary[] = [
  {
    id: '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',
    name: 'checkout-service',
    tier: 'tier-1',
    environment: 'production',
    repositoryUrl: 'https://github.com/sentinelops/checkout-service',
    repositoryName: 'checkout-service',
    description: 'Core e-commerce checkout and order placement pipeline',
    dependencies: ['inventory-service', 'payment-gateway-adapter'],
    version: 1,
    createdAt: '2026-10-25T00:00:00.000Z',
    updatedAt: '2026-10-25T00:00:00.000Z',
  },
  {
    id: '2c8e7acf-ccfe-4c3e-8c6e-bc9eccfe5cfe',
    name: 'inventory-service',
    tier: 'tier-1',
    environment: 'production',
    repositoryUrl: 'https://github.com/sentinelops/inventory-service',
    repositoryName: 'inventory-service',
    description: 'Real-time stock reservation and warehouse inventory catalog',
    dependencies: ['postgres-cluster'],
    version: 1,
    createdAt: '2026-10-25T00:00:00.000Z',
    updatedAt: '2026-10-25T00:00:00.000Z',
  },
  {
    id: '3d9f8bda-ddaf-4d4f-9d7f-cdafddef6dae',
    name: 'payment-gateway-adapter',
    tier: 'tier-2',
    environment: 'production',
    repositoryUrl: 'https://github.com/sentinelops/payment-gateway-adapter',
    repositoryName: 'payment-gateway-adapter',
    description: 'Third-party PSP circuit breaker and transaction settlement bridge',
    dependencies: [],
    version: 1,
    createdAt: '2026-10-25T00:00:00.000Z',
    updatedAt: '2026-10-25T00:00:00.000Z',
  },
];

export default function ServicesPage() {
  const [services, setServices] = useState<ServiceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tierFilter, setTierFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isFixtureData, setIsFixtureData] = useState(false);

  const apiClient = useMemo(() => new ApiClient(), []);

  const loadServices = () => {
    setLoading(true);
    setError(null);

    apiClient
      .getServices()
      .then((data) => {
        setServices(data);
        setIsFixtureData(false);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof ProblemDetailsClientError) {
          setError(`[HTTP ${err.status}]: ${err.detail || err.title}`);
        } else {
          setError('Backend cold-start / service unreachable. Mounting resilient fixture dataset.');
        }
        setServices(FALLBACK_SERVICES);
        setIsFixtureData(true);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadServices();
  }, [apiClient]);

  const filteredServices = useMemo(() => {
    return services.filter((svc) => {
      const matchesTier = tierFilter === 'all' || svc.tier === tierFilter;
      const matchesQuery =
        !searchQuery.trim() ||
        svc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (svc.description && svc.description.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesTier && matchesQuery;
    });
  }, [services, tierFilter, searchQuery]);

  const metrics = useMemo(() => {
    const total = services.length;
    const tier1Count = services.filter((s) => s.tier === 'tier-1').length;
    const totalDependencies = services.reduce((acc, s) => acc + (s.dependencies?.length || 0), 0);
    return { total, tier1Count, totalDependencies };
  }, [services]);

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb */}
      <Breadcrumbs items={[{ label: 'SERVICES REGISTRY', active: true }]} />

      {/* Page Header */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-100">Monitored Services Registry</h1>
            {isFixtureData && <FixturePill label="SYNTHETIC SERVICE FIXTURE" />}
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Authoritative inventory of monitored topology services, tier SLA classifications, upstream dependencies, and real-time health.
          </p>
        </div>

        <button
          onClick={loadServices}
          className="inline-flex items-center gap-2 self-start md:self-auto px-3 py-1.5 text-xs font-semibold rounded-md border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh Registry
        </button>
      </div>

      {/* Metrics Overview Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Monitored Services</span>
          <div className="mt-2 text-2xl font-bold text-slate-100 font-mono">{metrics.total}</div>
          <span className="text-[11px] text-slate-400">Registered in telemetry catalog</span>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Tier-1 Mission Critical</span>
          <div className="mt-2 text-2xl font-bold text-rose-400 font-mono">{metrics.tier1Count}</div>
          <span className="text-[11px] text-slate-400">Target RTO &lt; 5m • 99.99% Availability</span>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Topology Dependencies</span>
          <div className="mt-2 text-2xl font-bold text-cyan-400 font-mono">{metrics.totalDependencies}</div>
          <span className="text-[11px] text-slate-400">Inter-service communication links</span>
        </div>
      </div>

      {/* Filter and Search Toolbar */}
      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-800 bg-slate-900/60 p-4">
        {/* Tier Filter */}
        <div className="flex items-center gap-2">
          <label htmlFor="tier-filter" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Tier:
          </label>
          <select
            id="tier-filter"
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">All Tiers</option>
            <option value="tier-1">Tier-1 (Mission Critical)</option>
            <option value="tier-2">Tier-2 (Core Business)</option>
            <option value="tier-3">Tier-3 (Supporting)</option>
          </select>
        </div>

        {/* Text Search */}
        <div className="flex-1 min-w-[200px]">
          <input
            type="text"
            placeholder="Search service name or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="ml-auto text-xs text-slate-400">
          Showing <span className="font-semibold text-slate-200">{filteredServices.length}</span> of{' '}
          <span className="font-semibold text-slate-200">{services.length}</span> services
        </div>
      </div>

      {/* Error Recovery Banner */}
      {error && (
        <div role="alert" className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-4 text-amber-200 text-xs flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={loadServices}
            className="underline hover:text-amber-100 font-semibold ml-4"
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="rounded-lg border border-slate-800 bg-slate-900/30 p-5 space-y-4 animate-pulse">
              <div className="flex justify-between items-center">
                <div className="h-5 bg-slate-800 rounded w-1/3" />
                <div className="h-4 bg-slate-800 rounded w-16" />
              </div>
              <div className="h-3 bg-slate-800 rounded w-full" />
              <div className="h-3 bg-slate-800 rounded w-2/3" />
              <div className="pt-3 border-t border-slate-800 flex justify-between">
                <div className="h-4 bg-slate-800 rounded w-20" />
                <div className="h-4 bg-slate-800 rounded w-16" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredServices.length === 0 ? (
        /* Empty State */
        <div className="rounded-lg border border-slate-800 bg-slate-900/20 p-12 text-center">
          <div className="w-12 h-12 mx-auto rounded-full bg-slate-800/80 flex items-center justify-center text-slate-400 mb-3">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <h3 className="text-base font-semibold text-slate-200">No matching services found</h3>
          <p className="text-sm text-slate-400 mt-1 max-w-sm mx-auto">
            No monitored services matched your current tier or keyword search filters.
          </p>
          {(tierFilter !== 'all' || searchQuery) && (
            <button
              onClick={() => {
                setTierFilter('all');
                setSearchQuery('');
              }}
              className="mt-4 px-3 py-1.5 text-xs font-semibold rounded bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        /* Service Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredServices.map((service) => (
            <div
              key={service.id}
              className="rounded-lg border border-slate-800 bg-slate-900/40 p-5 flex flex-col justify-between hover:border-slate-700 transition-colors group"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <span className="font-mono text-xs font-bold text-emerald-400 block group-hover:text-emerald-300 transition-colors">
                      {service.name}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      env: {service.environment || 'production'}
                    </span>
                  </div>
                  <TierBadge tier={service.tier as ServiceTier} />
                </div>

                <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                  {service.description || 'No description provided for this service registry entry.'}
                </p>

                {/* Dependencies Section */}
                <div className="pt-2">
                  <span className="text-[10px] uppercase font-mono font-semibold text-slate-400 block mb-1">
                    Dependencies ({service.dependencies?.length || 0}):
                  </span>
                  {service.dependencies && service.dependencies.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {service.dependencies.map((dep, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-950 border border-slate-800 text-slate-300"
                        >
                          {dep}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[10px] text-slate-400 italic">No external dependencies</span>
                  )}
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="mt-5 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-[10px] font-mono text-slate-400">
                  v{service.version || 1}
                </span>

                <div className="flex items-center gap-3">
                  {service.repositoryUrl && (
                    <a
                      href={service.repositoryUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-400 hover:text-slate-200 transition-colors text-[11px]"
                      title="View source repository"
                    >
                      Repository &rarr;
                    </a>
                  )}

                  <Link
                    href={`/incidents`}
                    className="inline-flex items-center px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-[11px] transition-colors"
                  >
                    View Incidents
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

