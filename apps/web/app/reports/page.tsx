'use client';

/**
 * SentinelOps Post-Incident Reports Index & Viewer
 * Traceability: Spec Feature 10, Appendix K, Appendix N.9
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../contexts/AuthContext';
import { apiClient, ProblemDetailsClientError } from '../../lib/api-client';
import type { ReportRecord, ReportStatus, UpdateReportNarrativeDto } from '../../lib/contracts';
import { ReportViewerCard } from '../../components/reports/ReportViewerCard';
import { ReportEditorModal } from '../../components/reports/ReportEditorModal';
import { FixturePill } from '../../components/ui/FixturePill';
import { Breadcrumbs } from '../../components/navigation/Breadcrumbs';
import { FALLBACK_REPORT_RECORD, FALLBACK_REPORTS_LIST } from '../../lib/report-fixtures';

export default function ReportsPage() {
  const { user } = useAuth();
  const [reports, setReports] = useState<ReportRecord[]>(FALLBACK_REPORTS_LIST);
  const [selectedReport, setSelectedReport] = useState<ReportRecord>(FALLBACK_REPORT_RECORD);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  const userRole = user?.role || 'viewer';

  const loadReports = async (page: number = 1, status?: string) => {
    setIsLoading(true);
    try {
      const res = await apiClient.listReports({
        page,
        limit: 10,
        status: status && status !== 'all' ? (status as ReportStatus) : undefined,
      });
      if (res.data && res.data.length > 0) {
        setReports(res.data);
        setTotalPages(res.pagination.totalPages || 1);
        if (!selectedReport || !res.data.find((r) => r.id === selectedReport.id)) {
          setSelectedReport(res.data[0]);
        }
      }
    } catch {
      // Fallback gracefully to offline fixtures
      setReports(FALLBACK_REPORTS_LIST);
      setSelectedReport(FALLBACK_REPORT_RECORD);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReports(currentPage, statusFilter);
  }, [currentPage, statusFilter]);

  const handleSaveNarrative = async (dto: UpdateReportNarrativeDto) => {
    const updated = await apiClient.updateReportNarrative(selectedReport.id, dto, userRole);
    setSelectedReport(updated);
    setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    setBannerNotice(`Report narrative updated to version v${updated.version} successfully.`);
  };

  const handleDownloadEvidence = async () => {
    if (userRole === 'viewer') return;
    try {
      const pkg = await apiClient.downloadEvidence('ev-sig-a1b2c3d4e5f6', 'json', userRole);
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(pkg, null, 2));
      const anchor = document.createElement('a');
      anchor.setAttribute('href', dataStr);
      anchor.setAttribute('download', `evidence-package-${pkg.evidenceId}.json`);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setBannerNotice(`Evidence package ${pkg.evidenceId} downloaded successfully.`);
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError) {
        setBannerNotice(`Evidence download failed [HTTP ${err.status}]: ${err.detail || err.title}`);
      } else {
        setBannerNotice('Failed to download evidence package.');
      }
    }
  };

  return (
    <main className="space-y-6" role="main" aria-label="Post-Incident Reports">
      {/* Top Breadcrumb */}
      <Breadcrumbs items={[{ label: 'POST-MORTEM REPORTS', active: true }]} />

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-100">
              Post-Incident Reports & Review Repository
            </h1>
            <FixturePill label="APPENDIX K COMPLIANT" />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Standardized post-incident review documents combining immutable telemetry facts with human analysis.
          </p>
        </div>

        {/* Filter Controls */}
        <div className="flex items-center gap-2">
          <label htmlFor="status-filter" className="text-xs font-mono text-slate-400 uppercase">
            Filter:
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="draft">Draft Only</option>
            <option value="final">Final Only</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {bannerNotice && (
        <div
          data-testid="reports-banner-notice"
          className="rounded border border-emerald-500/40 bg-emerald-950/20 p-3 text-xs text-emerald-300 flex items-center justify-between"
        >
          <span>{bannerNotice}</span>
          <button onClick={() => setBannerNotice(null)} className="text-emerald-400 hover:text-emerald-200">
            &times;
          </button>
        </div>
      )}

      {/* Reports Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Reports Navigation Sidebar (List) */}
        <aside className="lg:col-span-4 space-y-3" aria-label="Reports Directory">
          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400 border-b border-slate-800/80 pb-2">
              <span className="font-semibold uppercase tracking-wider">Reports Directory</span>
              <span>{reports.length} listed</span>
            </div>

            <div className="space-y-2">
              {reports.map((rep) => {
                const isSelected = selectedReport?.id === rep.id;
                return (
                  <button
                    key={rep.id}
                    type="button"
                    data-testid={`report-list-item-${rep.id}`}
                    onClick={() => setSelectedReport(rep)}
                    className={`w-full text-left rounded border p-3 text-xs transition-colors ${
                      isSelected
                        ? 'border-emerald-500/80 bg-emerald-950/20 text-slate-100'
                        : 'border-slate-800/80 bg-slate-950/60 text-slate-300 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono font-bold text-emerald-400 text-[11px]">
                        {rep.generatedJson?.incident?.number || 'INC-0001'}
                      </span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 uppercase">
                        {rep.status} &middot; v{rep.version}
                      </span>
                    </div>
                    <div className="font-semibold text-slate-200 line-clamp-1">{rep.title}</div>
                    <div className="mt-1 flex items-center justify-between text-[10px] font-mono text-slate-500">
                      <span>{rep.generatedJson?.incident?.service || 'service'}</span>
                      <span>{new Date(rep.updatedAt || rep.createdAt).toLocaleDateString()}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs font-mono">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="rounded bg-slate-800 px-2 py-1 text-slate-300 disabled:opacity-40"
                >
                  &larr; Prev
                </button>
                <span className="text-slate-400">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded bg-slate-800 px-2 py-1 text-slate-300 disabled:opacity-40"
                >
                  Next &rarr;
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Selected Report Inspection View */}
        <section className="lg:col-span-8" aria-label="Report Inspection">
          {selectedReport && selectedReport.generatedJson ? (
            <ReportViewerCard
              report={selectedReport.generatedJson}
              reportRecord={selectedReport}
              userRole={userRole}
              onEditClick={() => setIsEditorOpen(true)}
              onDownloadEvidence={handleDownloadEvidence}
              onRefreshClick={() => loadReports(currentPage, statusFilter)}
            />
          ) : (
            <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-8 text-center text-slate-400 text-xs">
              No report selected. Select an incident report from the directory.
            </div>
          )}
        </section>
      </div>

      {/* Narrative Editor Modal */}
      {selectedReport && (
        <ReportEditorModal
          reportRecord={selectedReport}
          userRole={userRole}
          isOpen={isEditorOpen}
          onClose={() => setIsEditorOpen(false)}
          onSave={handleSaveNarrative}
          onReloadLatest={() => loadReports(currentPage, statusFilter)}
        />
      )}
    </main>
  );
}

