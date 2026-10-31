'use client';

/**
 * SentinelOps Post-Incident Report Narrative Editor Modal
 * Traceability: Spec Feature 10, Appendix K, Appendix N.9
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import type { ReportRecord, UpdateReportNarrativeDto, UserRole, RootCauseStatus, ReportStatus } from '../../lib/contracts';
import { ProblemDetailsClientError } from '../../lib/api-client';

interface ReportEditorModalProps {
  reportRecord: ReportRecord;
  userRole?: UserRole;
  isOpen: boolean;
  onClose: () => void;
  onSave: (dto: UpdateReportNarrativeDto) => Promise<void>;
  onReloadLatest?: () => void;
}

export function ReportEditorModal({
  reportRecord,
  userRole = 'responder',
  isOpen,
  onClose,
  onSave,
  onReloadLatest,
}: ReportEditorModalProps) {
  const isViewer = userRole === 'viewer';

  // Form states initialized from reportRecord
  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');
  const [executiveSummary, setExecutiveSummary] = useState(reportRecord.executiveSummary || '');
  const [impact, setImpact] = useState(reportRecord.impact || '');
  const [resolution, setResolution] = useState(reportRecord.resolution || '');
  const [narrativeMarkdown, setNarrativeMarkdown] = useState(reportRecord.narrativeMarkdown || '');
  const [rootCauseStatus, setRootCauseStatus] = useState<RootCauseStatus>(reportRecord.rootCauseStatus || 'confirmed');
  const [reportStatus, setReportStatus] = useState<ReportStatus>(reportRecord.status || 'draft');
  const [followUpsText, setFollowUpsText] = useState((reportRecord.followUps || []).join('\n'));
  const [limitationsText, setLimitationsText] = useState((reportRecord.limitations || []).join('\n'));

  // Saving / Conflict states
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer) return;

    setIsSaving(true);
    setErrorMsg(null);
    setIsConflict(false);

    try {
      const followUps = followUpsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      const limitations = limitationsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const dto: UpdateReportNarrativeDto = {
        version: reportRecord.version, // Enforces optimistic concurrency
        executiveSummary: executiveSummary.trim(),
        impact: impact.trim(),
        resolution: resolution.trim(),
        narrativeMarkdown: narrativeMarkdown.trim(),
        rootCauseStatus,
        status: reportStatus,
        followUps,
        limitations,
      };

      await onSave(dto);
      onClose();
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.isConflict) {
        setIsConflict(true);
        setErrorMsg('Optimistic locking conflict (HTTP 409): This report has been updated by another responder. Please reload the latest revision.');
      } else if (err instanceof ProblemDetailsClientError) {
        setErrorMsg(`Save rejected [HTTP ${err.status}]: ${err.detail || err.title}`);
      } else {
        setErrorMsg('Failed to save report narrative. Network failure or server error.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-editor-title"
      data-testid="report-editor-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm overflow-y-auto"
    >
      <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 p-6 space-y-5 shadow-2xl my-8 max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-emerald-400">
                EDIT NARRATIVE &middot; v{reportRecord.version}
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-mono text-slate-400">
                Optimistic Locking Active
              </span>
            </div>
            <h2 id="report-editor-title" className="text-lg font-bold text-slate-100">
              {reportRecord.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
            aria-label="Close dialog"
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        {/* Authoritative Facts Invariant Disclaimer Banner */}
        <div className="rounded border border-cyan-800/60 bg-cyan-950/20 p-3 text-xs text-cyan-300 flex items-start gap-2.5">
          <span className="font-bold text-cyan-400 font-mono shrink-0">[FACTS LOCKED]</span>
          <p className="leading-relaxed">
            Per SentinelOps Section 6 Feature 10 invariants: Authoritative incident facts (Timeline timestamps,
            evidence IDs, diagnostic tool traces, simulated remediation actions, and verification metrics)
            are immutable and protected against alteration. Only human commentary, analysis, status, and action items may be edited.
          </p>
        </div>

        {/* Optimistic Conflict or Error Banner */}
        {errorMsg && (
          <div
            data-testid="editor-error-banner"
            className="rounded border border-rose-800/60 bg-rose-950/30 p-3 text-xs text-rose-300 flex items-center justify-between"
          >
            <span>{errorMsg}</span>
            {isConflict && onReloadLatest && (
              <button
                type="button"
                onClick={onReloadLatest}
                className="ml-3 rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Reload Latest State
              </button>
            )}
          </div>
        )}

        {/* Form Body (Scrollable) */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto space-y-4 pr-1">
          {/* Status & Root Cause Status Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="report-status-select" className="text-xs font-mono font-semibold text-slate-400 uppercase">
                Report Lifecycle Status
              </label>
              <select
                id="report-status-select"
                value={reportStatus}
                disabled={isViewer || isSaving}
                onChange={(e) => setReportStatus(e.target.value as ReportStatus)}
                className="w-full rounded border border-slate-700 bg-slate-950 p-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              >
                <option value="draft">Draft (in review)</option>
                <option value="final">Final (published)</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="root-cause-select" className="text-xs font-mono font-semibold text-slate-400 uppercase">
                Root Cause Attribution Status
              </label>
              <select
                id="root-cause-select"
                value={rootCauseStatus}
                disabled={isViewer || isSaving}
                onChange={(e) => setRootCauseStatus(e.target.value as RootCauseStatus)}
                className="w-full rounded border border-slate-700 bg-slate-950 p-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              >
                <option value="confirmed">Confirmed</option>
                <option value="likely">Likely</option>
                <option value="undetermined">Undetermined</option>
              </select>
            </div>
          </div>

          {/* Executive Summary */}
          <div className="space-y-1">
            <label htmlFor="exec-summary-input" className="text-xs font-mono font-semibold text-slate-400 uppercase">
              Executive Summary
            </label>
            <textarea
              id="exec-summary-input"
              rows={2}
              value={executiveSummary}
              disabled={isViewer || isSaving}
              onChange={(e) => setExecutiveSummary(e.target.value)}
              className="w-full rounded border border-slate-700 bg-slate-950 p-2.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Customer Impact & Resolution */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="impact-input" className="text-xs font-mono font-semibold text-slate-400 uppercase">
                Customer & System Impact
              </label>
              <textarea
                id="impact-input"
                rows={2}
                value={impact}
                disabled={isViewer || isSaving}
                onChange={(e) => setImpact(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 p-2.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="resolution-input" className="text-xs font-mono font-semibold text-slate-400 uppercase">
                Resolution & Mitigation Narrative
              </label>
              <textarea
                id="resolution-input"
                rows={2}
                value={resolution}
                disabled={isViewer || isSaving}
                onChange={(e) => setResolution(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 p-2.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Narrative Markdown Editor & Live Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="narrative-markdown-input" className="text-xs font-mono font-semibold text-slate-400 uppercase">
                Detailed Narrative Markdown
              </label>
              <div className="flex rounded border border-slate-700 bg-slate-950 p-0.5 text-xs">
                <button
                  type="button"
                  data-testid="tab-write"
                  onClick={() => setActiveTab('write')}
                  className={`rounded px-2.5 py-0.5 font-mono ${
                    activeTab === 'write' ? 'bg-slate-800 text-slate-100 font-bold' : 'text-slate-400'
                  }`}
                >
                  Write
                </button>
                <button
                  type="button"
                  data-testid="tab-preview"
                  onClick={() => setActiveTab('preview')}
                  className={`rounded px-2.5 py-0.5 font-mono ${
                    activeTab === 'preview' ? 'bg-slate-800 text-slate-100 font-bold' : 'text-slate-400'
                  }`}
                >
                  Preview
                </button>
              </div>
            </div>

            {activeTab === 'write' ? (
              <textarea
                id="narrative-markdown-input"
                rows={6}
                value={narrativeMarkdown}
                disabled={isViewer || isSaving}
                onChange={(e) => setNarrativeMarkdown(e.target.value)}
                className="w-full font-mono rounded border border-slate-700 bg-slate-950 p-2.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none leading-relaxed"
                placeholder="# Post-Incident Review Narrative..."
              />
            ) : (
              <div
                data-testid="narrative-preview-panel"
                className="w-full rounded border border-slate-800 bg-slate-950/80 p-4 text-xs text-slate-300 space-y-2 max-h-48 overflow-y-auto font-sans leading-relaxed whitespace-pre-wrap"
              >
                {narrativeMarkdown || '(No narrative markdown provided yet.)'}
              </div>
            )}
          </div>

          {/* Action Items & Limitations (one item per line) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="follow-ups-input" className="text-xs font-mono font-semibold text-slate-400 uppercase">
                Action Items (One per line)
              </label>
              <textarea
                id="follow-ups-input"
                rows={3}
                value={followUpsText}
                disabled={isViewer || isSaving}
                onChange={(e) => setFollowUpsText(e.target.value)}
                placeholder="Increase connection pool size&#10;Implement circuit breaker"
                className="w-full font-mono rounded border border-slate-700 bg-slate-950 p-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="limitations-input" className="text-xs font-mono font-semibold text-slate-400 uppercase">
                Limitations & Gaps (One per line)
              </label>
              <textarea
                id="limitations-input"
                rows={3}
                value={limitationsText}
                disabled={isViewer || isSaving}
                onChange={(e) => setLimitationsText(e.target.value)}
                placeholder="Payment gateway logs unobserved&#10;Database metrics delayed"
                className="w-full font-mono rounded border border-slate-700 bg-slate-950 p-2 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Footer Controls */}
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-testid="save-report-button"
              disabled={isViewer || isSaving}
              className="rounded bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {isSaving ? 'Saving Changes...' : 'Save Report Revision'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

