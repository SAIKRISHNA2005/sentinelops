'use client';

/**
 * Runbooks Management Console Component
 * Traceability: Spec Feature 7, Feature 11, Appendix J
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState, useMemo } from 'react';
import type { Runbook, RunbookCategory, UserRole } from '../../lib/contracts';
import { RunbookDetailModal } from './RunbookDetailModal';

export interface RunbooksConsoleProps {
  initialRunbooks: Runbook[];
  userRole?: UserRole;
  className?: string;
}

const CATEGORIES: { label: string; value: RunbookCategory | 'all' }[] = [
  { label: 'All SOPs', value: 'all' },
  { label: 'Database', value: 'database' },
  { label: 'Networking', value: 'networking' },
  { label: 'Deployment', value: 'deployment' },
  { label: 'Incident Response', value: 'incident_response' },
  { label: 'Queue / Async', value: 'queue' },
  { label: 'Performance', value: 'performance' },
];

export function RunbooksConsole({
  initialRunbooks,
  userRole = 'viewer',
  className = '',
}: RunbooksConsoleProps) {
  const [runbooks, setRunbooks] = useState<Runbook[]>(initialRunbooks);
  const [selectedCategory, setSelectedCategory] = useState<RunbookCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeRunbook, setActiveRunbook] = useState<Runbook | null>(null);

  const isViewer = userRole === 'viewer';

  // Filtered and searched runbooks
  const filteredRunbooks = useMemo(() => {
    return runbooks.filter((rb) => {
      // Category filter
      if (selectedCategory !== 'all' && rb.category !== selectedCategory) {
        return false;
      }

      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = rb.title.toLowerCase().includes(q);
        const matchesSlug = rb.slug.toLowerCase().includes(q);
        const matchesContent = rb.currentContent?.toLowerCase().includes(q) ?? false;
        const matchesSignature = rb.errorSignature?.toLowerCase().includes(q) ?? false;
        const matchesService = rb.serviceName?.toLowerCase().includes(q) ?? false;
        return matchesTitle || matchesSlug || matchesContent || matchesSignature || matchesService;
      }

      return true;
    });
  }, [runbooks, selectedCategory, searchQuery]);

  const handleArchive = async (runbookId: string) => {
    if (isViewer) return;
    setRunbooks((prev) => prev.filter((rb) => rb.id !== runbookId));
    setActiveRunbook(null);
  };

  return (
    <div className={`space-y-6 ${className}`} data-testid="runbooks-console">
      {/* Top Header Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-800 bg-slate-900/60 p-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-emerald-400 font-bold text-sm">◈</span>
            <h1 className="text-xl font-bold tracking-tight text-slate-100 font-sans">
              Standard Operating Procedures & Runbooks
            </h1>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              FEATURE 7 • IMMUTABLE SOPs
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400 font-sans leading-relaxed">
            Curated standard operating procedures, failure diagnostics, mitigation protocols, and immutable historical versions.
          </p>
        </div>

        {/* Stats Pill */}
        <div className="flex items-center gap-3 text-xs font-mono">
          <div className="px-3 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300">
            Total SOPs: <strong className="text-emerald-400">{runbooks.length}</strong>
          </div>
          <div className="px-3 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300">
            Categories: <strong className="text-cyan-400">6 Active</strong>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Runbook Categories">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              role="tab"
              aria-selected={selectedCategory === cat.value}
              onClick={() => setSelectedCategory(cat.value)}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-all ${
                selectedCategory === cat.value
                  ? 'bg-emerald-600 text-white font-semibold shadow-md'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
              }`}
              data-testid={`category-tab-${cat.value}`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <input
            type="text"
            placeholder="Search runbooks by title, signature, or keyword..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded border border-slate-700 bg-slate-950 px-3.5 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-emerald-500 focus:outline-none font-sans"
            data-testid="runbook-search-input"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 text-xs"
              aria-label="Clear search query"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Runbook Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredRunbooks.map((rb) => (
          <div
            key={rb.id}
            className="flex flex-col justify-between rounded-lg border border-slate-800 bg-slate-900/40 p-5 space-y-4 hover:border-slate-700 transition-all shadow-md group"
            data-testid={`runbook-card-${rb.id}`}
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-cyan-950/60 text-cyan-300 border border-cyan-800/60">
                  {rb.category}
                </span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
                  v{rb.currentVersion}
                </span>
              </div>

              <h3 className="text-sm font-bold text-slate-100 group-hover:text-emerald-300 transition-colors line-clamp-2 font-sans">
                {rb.title}
              </h3>

              {rb.currentContent && (
                <p className="text-xs text-slate-400 line-clamp-3 font-sans leading-relaxed">
                  {rb.currentContent}
                </p>
              )}

              {rb.errorSignature && (
                <div className="pt-1">
                  <span className="text-[10px] font-mono text-slate-500 block uppercase">Trigger Signature</span>
                  <code className="text-[11px] font-mono text-amber-300/90 truncate block">
                    {rb.errorSignature}
                  </code>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
              <span className="text-[11px] text-slate-500 font-mono">
                Service: {rb.serviceName || 'General'}
              </span>

              <button
                type="button"
                onClick={() => setActiveRunbook(rb)}
                className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs transition-colors"
                data-testid={`inspect-runbook-${rb.id}`}
              >
                Inspect SOP &rarr;
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State */}
      {filteredRunbooks.length === 0 && (
        <div
          className="rounded-lg border border-dashed border-slate-800 bg-slate-950/50 p-12 text-center space-y-3"
          data-testid="no-runbooks-found"
        >
          <span className="text-3xl text-slate-600 block">📖</span>
          <h3 className="text-sm font-bold text-slate-300 font-mono">
            No Relevant Runbook Found
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto font-sans leading-relaxed">
            No standard operating procedures matched your query &ldquo;{searchQuery}&rdquo;. Try adjusting search terms or clearing category filters.
          </p>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="px-3.5 py-1.5 text-xs font-semibold rounded bg-slate-800 text-emerald-400 hover:bg-slate-700 transition-colors"
            >
              Clear Search Query
            </button>
          )}
        </div>
      )}

      {/* Detail Modal */}
      {activeRunbook && (
        <RunbookDetailModal
          runbook={activeRunbook}
          userRole={userRole}
          isOpen={Boolean(activeRunbook)}
          onClose={() => setActiveRunbook(null)}
          onArchive={handleArchive}
        />
      )}
    </div>
  );
}

