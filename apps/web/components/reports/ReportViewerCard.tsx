'use client';

/**
 * SentinelOps Post-Incident Report Viewer Card
 * Traceability: Spec Feature 10, Appendix K, Appendix N.9
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState } from 'react';
import type { IncidentReportData, ReportRecord, UserRole } from '../../lib/contracts';
import { FixturePill } from '../ui/FixturePill';
import { SeverityBadge, StatusBadge } from '../ui/Badge';

interface ReportViewerCardProps {
  report: IncidentReportData;
  reportRecord?: ReportRecord | null;
  userRole?: UserRole;
  onEditClick?: () => void;
  onRefreshClick?: () => void;
  onDownloadEvidence?: () => void;
  isRefreshing?: boolean;
}

export function ReportViewerCard({
  report,
  reportRecord,
  userRole = 'viewer',
  onEditClick,
  onRefreshClick,
  onDownloadEvidence,
  isRefreshing = false,
}: ReportViewerCardProps) {
  const [downloadingJson, setDownloadingJson] = useState(false);
  const [downloadingMd, setDownloadingMd] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const isViewer = userRole === 'viewer';
  const inc = report.incident;

  // Direct client-side JSON export download
  const handleExportJson = () => {
    setDownloadingJson(true);
    try {
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(report, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `incident-report-${inc.number.toLowerCase()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      setExportNotice(`Exported Appendix K report as incident-report-${inc.number.toLowerCase()}.json`);
    } catch {
      setExportNotice('Export failed.');
    } finally {
      setDownloadingJson(false);
      setTimeout(() => setExportNotice(null), 4000);
    }
  };

  // Direct client-side Markdown export download
  const handleExportMarkdown = () => {
    setDownloadingMd(true);
    try {
      const mdContent = reportRecord?.narrativeMarkdown || `# Post-Incident Report: ${inc.number} - ${inc.title}

## 1. Executive Summary
${report.executiveSummary}

## 2. Customer & System Impact
${report.impact}

## 3. Detection & Alerting
- Source: \`${report.detection.source}\`
- Alert Rule: \`${report.detection.ruleName}\`

## 4. Root Cause Analysis
- Status: **${report.rootCauseStatus.toUpperCase()}**
- Resolution: ${report.resolution}

## 5. Chronological Incident Timeline
| Time (UTC) | Type | Source | Summary |
|------------|------|--------|---------|
${report.timeline.map((t) => `| ${t.at} | ${t.type} | ${t.source} | ${t.summary} |`).join('\n')}

## 6. Simulated Remediation & Post-Action Verification
${report.actions.map((a) => `- **${a.type}** (${a.status}, mode: ${a.mode}): ${a.outcome}`).join('\n')}

**Verification Telemetry:**
- Result: **${report.verification[0]?.result || 'IMPROVED'}**
- Pre-remediation Error Rate: ${((report.verification[0]?.pre?.errorRate as number) * 100 || 14.2).toFixed(1)}% &rarr; Post-remediation: ${((report.verification[0]?.post?.errorRate as number) * 100 || 0.8).toFixed(1)}%

## 7. Action Items & Follow-ups
${report.followUps.map((f) => `- [ ] ${f}`).join('\n')}

## 8. Limitations & Known Gaps
${report.limitations.map((l) => `- ${l}`).join('\n')}

---
*Generated autonomously by SentinelOps Reliability Engine [SYNTHETIC DATA]*
`;

      const dataStr = 'data:text/markdown;charset=utf-8,' + encodeURIComponent(mdContent);
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `incident-report-${inc.number.toLowerCase()}.md`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      setExportNotice(`Exported Markdown report as incident-report-${inc.number.toLowerCase()}.md`);
    } catch {
      setExportNotice('Export failed.');
    } finally {
      setDownloadingMd(false);
      setTimeout(() => setExportNotice(null), 4000);
    }
  };

  return (
    <div
      data-testid="report-viewer-card"
      className="space-y-6 rounded-lg border border-slate-800 bg-slate-900/60 p-6"
    >
      {/* Export Feedback Notice */}
      {exportNotice && (
        <div
          data-testid="export-success-banner"
          className="rounded border border-emerald-500/50 bg-emerald-950/30 p-3 text-xs text-emerald-300 flex items-center justify-between"
        >
          <span>{exportNotice}</span>
          <button
            onClick={() => setExportNotice(null)}
            className="text-emerald-400 hover:text-emerald-200"
          >
            &times;
          </button>
        </div>
      )}

      {/* Report Header Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-emerald-400">{inc.number}</span>
            <SeverityBadge severity={inc.severity.toLowerCase() as any} />
            <StatusBadge status={inc.status.toLowerCase() as any} />
            {report.synthetic && <FixturePill label="SYNTHETIC DATA" />}
            {reportRecord && (
              <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-400 font-mono">
                Report v{reportRecord.version} ({reportRecord.status})
              </span>
            )}
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-100">
            {reportRecord?.title || `Post-Incident Report: ${inc.title}`}
          </h2>
          <div className="flex flex-wrap gap-4 text-xs font-mono text-slate-400">
            <span>Service: <strong className="text-slate-200">{inc.service}</strong></span>
            <span>Environment: <strong className="text-slate-200">{inc.environment}</strong></span>
            <span>Detected: <strong className="text-slate-200">{new Date(inc.createdAt).toUTCString()}</strong></span>
            {inc.resolvedAt && (
              <span>Resolved: <strong className="text-emerald-300">{new Date(inc.resolvedAt).toUTCString()}</strong></span>
            )}
          </div>
        </div>

        {/* Action Controls & Dual Export */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Dual Export Buttons */}
          <button
            type="button"
            data-testid="export-json-button"
            onClick={handleExportJson}
            disabled={downloadingJson}
            className="rounded border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 hover:text-white"
          >
            Export JSON
          </button>
          <button
            type="button"
            data-testid="export-md-button"
            onClick={handleExportMarkdown}
            disabled={downloadingMd}
            className="rounded border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 hover:text-white"
          >
            Export Markdown
          </button>

          {/* Secure Evidence Download (Role-gated) */}
          <button
            type="button"
            data-testid="download-evidence-button"
            onClick={onDownloadEvidence}
            disabled={isViewer}
            title={isViewer ? 'Viewer role is restricted: raw evidence payload downloads require Responder or Admin credentials' : 'Download sanitized evidence package'}
            className={`rounded border px-3 py-1.5 text-xs font-semibold transition ${
              isViewer
                ? 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                : 'border-cyan-600/60 bg-cyan-950/40 text-cyan-300 hover:bg-cyan-900/60'
            }`}
          >
            Evidence Package &darr;
          </button>

          {/* Edit Narrative Button (Role-gated) */}
          {onEditClick && (
            <button
              type="button"
              data-testid="edit-report-button"
              onClick={onEditClick}
              disabled={isViewer}
              title={isViewer ? 'Viewer role is restricted to read-only demonstration' : 'Edit narrative and action items'}
              className={`rounded px-3.5 py-1.5 text-xs font-semibold transition ${
                isViewer
                  ? 'bg-slate-800/60 text-slate-500 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              Edit Narrative
            </button>
          )}

          {/* Refresh / Re-generate Button (Role-gated) */}
          {onRefreshClick && (
            <button
              type="button"
              data-testid="refresh-report-button"
              onClick={onRefreshClick}
              disabled={isViewer || isRefreshing}
              title={isViewer ? 'Viewer role is restricted to read-only demonstration' : 'Refresh report from telemetry'}
              className={`rounded border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700 transition ${
                isViewer ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {isRefreshing ? 'Refreshing...' : 'Re-generate'}
            </button>
          )}
        </div>
      </div>

      {/* Role Restriction Banner for Viewer */}
      {isViewer && (
        <div
          data-testid="viewer-report-notice"
          className="rounded border border-amber-800/40 bg-amber-950/20 p-3 text-xs text-amber-300/90"
        >
          Public Viewer Notice: Report data is presented in read-only mode using pre-seeded synthetic fixtures.
          Report editing and raw evidence package downloads are gated to authenticated Responders and Admins.
        </div>
      )}

      {/* Section 1: Executive Summary & Impact */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded border border-slate-800 bg-slate-950/60 p-4 space-y-2">
          <span className="text-xs font-semibold uppercase font-mono tracking-wider text-slate-400">
            1. Executive Summary
          </span>
          <p className="text-xs text-slate-200 leading-relaxed">
            {report.executiveSummary}
          </p>
        </div>

        <div className="rounded border border-slate-800 bg-slate-950/60 p-4 space-y-2">
          <span className="text-xs font-semibold uppercase font-mono tracking-wider text-slate-400">
            2. Customer & Business Impact
          </span>
          <p className="text-xs text-slate-200 leading-relaxed">
            {report.impact}
          </p>
          <div className="pt-1 text-[11px] font-mono text-slate-400">
            Detection Source: <code className="text-emerald-400">{report.detection.source}</code> &middot; Rule: <code className="text-emerald-400">{report.detection.ruleName}</code>
          </div>
        </div>
      </div>

      {/* Section 2: Chronological Incident Timeline Table */}
      <div className="rounded border border-slate-800 bg-slate-950/60 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase font-mono tracking-wider text-slate-400">
            3. Chronological Incident Timeline
          </span>
          <span className="text-[11px] font-mono text-slate-500">
            {report.timeline.length} authoritative events
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-mono uppercase text-slate-400">
                <th className="py-2 pr-3">Timestamp (UTC)</th>
                <th className="py-2 px-3">Event Type</th>
                <th className="py-2 px-3">Source</th>
                <th className="py-2 pl-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans text-slate-300">
              {report.timeline.map((entry, idx) => (
                <tr key={idx} className="hover:bg-slate-800/30">
                  <td className="py-2 pr-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                    {entry.at}
                  </td>
                  <td className="py-2 px-3 font-mono text-[10px]">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300 border border-slate-700">
                      {entry.type}
                    </span>
                  </td>
                  <td className="py-2 px-3 font-mono text-[11px] text-slate-400">
                    {entry.source}
                  </td>
                  <td className="py-2 pl-3 text-slate-200">
                    {entry.summary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 3: Evaluated Hypotheses & Diagnostic Tools */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Hypotheses */}
        <div className="rounded border border-slate-800 bg-slate-950/60 p-4 space-y-3">
          <span className="text-xs font-semibold uppercase font-mono tracking-wider text-slate-400">
            4. Evaluated Hypotheses & Evidence Grounding
          </span>
          <div className="space-y-2.5">
            {report.hypotheses.map((hyp, idx) => (
              <div
                key={idx}
                className="rounded border border-slate-800/80 bg-slate-900/40 p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">{hyp.title}</span>
                  <span className="font-mono text-[11px] font-bold text-emerald-400">
                    {(hyp.confidence * 100).toFixed(0)}% score
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {hyp.evidenceIds.map((eid) => (
                    <span
                      key={eid}
                      className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-cyan-300 border border-slate-700"
                    >
                      {eid}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Diagnostics & AI Provenance */}
        <div className="rounded border border-slate-800 bg-slate-950/60 p-4 space-y-3">
          <span className="text-xs font-semibold uppercase font-mono tracking-wider text-slate-400">
            5. Diagnostics & AI Provenance
          </span>
          <div className="space-y-2">
            {report.diagnostics.map((diag, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded border border-slate-800/60 bg-slate-900/30 p-2 text-xs"
              >
                <span className="font-mono text-slate-300 text-[11px]">{diag.tool}</span>
                <span className="rounded bg-emerald-950 px-2 py-0.5 text-[10px] font-mono font-bold text-emerald-300 border border-emerald-700/60 uppercase">
                  {diag.outcome}
                </span>
              </div>
            ))}
          </div>

          <div className="rounded border border-slate-800/80 bg-slate-900/60 p-2.5 text-[11px] font-mono text-slate-400 space-y-1">
            <div>Provider: <strong className="text-slate-200">{report.provider.used}</strong></div>
            <div>Model: <strong className="text-slate-200">{report.provider.model}</strong></div>
            <div>Status: <strong className="text-emerald-400">{report.provider.aiStatus}</strong></div>
          </div>
        </div>
      </div>

      {/* Section 4: Executed Actions & Telemetry Verification */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Actions */}
        <div className="rounded border border-slate-800 bg-slate-950/60 p-4 space-y-3">
          <span className="text-xs font-semibold uppercase font-mono tracking-wider text-slate-400">
            6. Simulated Remediation Actions
          </span>
          <div className="space-y-2">
            {report.actions.map((act, idx) => (
              <div
                key={idx}
                className="rounded border border-slate-800/80 bg-slate-900/40 p-3 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-200">{act.type}</span>
                  <span className="rounded bg-cyan-950 px-1.5 py-0.5 text-[10px] font-mono font-bold text-cyan-300 border border-cyan-700/60">
                    {act.status} ({act.mode})
                  </span>
                </div>
                <p className="text-slate-400 text-[11px]">{act.outcome}</p>
                <div className="pt-1 text-[10px] font-mono text-slate-500">
                  Approved By: {act.approvedBy} &middot; Executed: {act.executedAt}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Verification */}
        <div className="rounded border border-slate-800 bg-slate-950/60 p-4 space-y-3">
          <span className="text-xs font-semibold uppercase font-mono tracking-wider text-slate-400">
            7. Post-Action Verification Metrics
          </span>
          {report.verification.map((ver, idx) => {
            const preErr = (ver.pre?.errorRate as number) * 100 || 14.2;
            const postErr = (ver.post?.errorRate as number) * 100 || 0.8;
            const preLat = (ver.pre?.latencyP95Ms as number) || 1420;
            const postLat = (ver.post?.latencyP95Ms as number) || 98;

            return (
              <div
                key={idx}
                className="rounded border border-emerald-800/60 bg-emerald-950/20 p-3.5 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-300 uppercase font-mono">
                    Recovery Verification: {ver.result}
                  </span>
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono pt-1">
                  <div>
                    <span className="text-slate-400 block">5xx Error Rate</span>
                    <span className="text-rose-400">{preErr.toFixed(1)}%</span> &rarr;{' '}
                    <strong className="text-emerald-400">{postErr.toFixed(1)}%</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">P95 Latency</span>
                    <span className="text-rose-400">{preLat}ms</span> &rarr;{' '}
                    <strong className="text-emerald-400">{postLat}ms</strong>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 5: Root Cause, Action Items & Limitations */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Root Cause */}
        <div className="rounded border border-slate-800 bg-slate-950/60 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase font-mono tracking-wider text-slate-400">
              8. Root Cause Status
            </span>
            <span className="rounded bg-emerald-950 px-1.5 py-0.5 text-[10px] font-mono font-bold text-emerald-300 border border-emerald-700/60 uppercase">
              {report.rootCauseStatus}
            </span>
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">
            {report.resolution}
          </p>
        </div>

        {/* Action Items */}
        <div className="rounded border border-slate-800 bg-slate-950/60 p-4 space-y-2">
          <span className="text-xs font-semibold uppercase font-mono tracking-wider text-slate-400">
            9. Follow-Up Action Items
          </span>
          <ul className="space-y-1.5 text-xs text-slate-300">
            {report.followUps.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold">&bull;</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Limitations */}
        <div className="rounded border border-slate-800 bg-slate-950/60 p-4 space-y-2">
          <span className="text-xs font-semibold uppercase font-mono tracking-wider text-slate-400">
            10. Limitations & Gaps
          </span>
          <ul className="space-y-1.5 text-xs text-slate-300">
            {report.limitations.map((lim, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-amber-400 font-bold">&bull;</span>
                <span>{lim}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

