/**
 * SentinelOps Post-Incident Report Builder Service
 * Traceability: Spec Feature 10, Appendix K, Appendix N.9
 * Authors: Sai Krishnaa (Backend & Infrastructure Lead)
 */

import type {
  IncidentReportData,
  ReportRecord,
  UpdateReportNarrativeDto,
  ReportStatus,
  RootCauseStatus,
  ReportExportFormat,
} from '../../../packages/contracts/src/reports.ts';
import { ProblemDetailsError } from '../common/filters/problem-details-exception.filter.ts';

export interface ReportBuilderInput {
  incident: {
    id: string;
    incidentNumber: string;
    title: string;
    severity: string;
    status: string;
    serviceName: string;
    environment: string;
    createdAt: string;
    resolvedAt?: string;
  };
  executiveSummary?: string;
  impact?: string;
  detection?: {
    source: string;
    ruleName: string;
  };
  timeline?: Array<{
    at: string;
    type: string;
    source: string;
    ref: string;
    summary: string;
  }>;
  hypotheses?: Array<{
    title: string;
    confidence: number;
    confidenceLabel?: string;
    evidenceIds: string[];
    counterEvidenceIds?: string[];
    nextChecks?: string[];
  }>;
  diagnostics?: Array<{
    tool: string;
    at: string;
    outcome: 'ok' | 'unavailable' | 'error';
  }>;
  actions?: Array<{
    proposalId: string;
    type: string;
    status: string;
    approvedBy: string;
    executedAt: string;
    mode: string;
    outcome: string;
  }>;
  verification?: Array<{
    result: 'IMPROVED' | 'NOT_IMPROVED' | 'UNKNOWN';
    pre: Record<string, unknown>;
    post: Record<string, unknown>;
    thresholds: Record<string, unknown>;
  }>;
  rootCauseStatus?: RootCauseStatus;
  resolution?: string;
  followUps?: string[];
  limitations?: string[];
  runbooks?: Array<{
    id: string;
    version: number;
    section: string;
  }>;
  provider?: {
    used: string;
    model: string;
    fallbackPath: string[];
    aiStatus: 'succeeded' | 'failed' | 'fallback' | 'skipped';
  };
  isSynthetic?: boolean;
}

export class ReportBuilderService {
  /**
   * Builds canonical Appendix K IncidentReportData from authoritative inputs.
   */
  public buildReportData(input: ReportBuilderInput): IncidentReportData {
    const isSynthetic = input.isSynthetic ?? (process.env.DEMO_EXECUTION_PROFILE === 'hosted_fixture' || true);

    const reportData: IncidentReportData = {
      incident: {
        number: input.incident.incidentNumber,
        title: input.incident.title,
        severity: input.incident.severity,
        status: input.incident.status,
        service: input.incident.serviceName,
        environment: input.incident.environment,
        createdAt: input.incident.createdAt,
        resolvedAt: input.incident.resolvedAt,
      },
      synthetic: isSynthetic,
      executiveSummary:
        input.executiveSummary ||
        `On ${input.incident.createdAt}, service "${input.incident.serviceName}" suffered an elevated error rate and performance degradation in ${input.incident.environment}. Automated investigation, diagnostic telemetry collection, and simulated remediation proposals were executed.`,
      impact: input.impact || 'Service degraded; elevated 5xx error responses observed by client checkout flows.',
      detection: input.detection || {
        source: 'alert',
        ruleName: `${input.incident.serviceName}-HighErrorRate`,
      },
      timeline: input.timeline || [
        {
          at: input.incident.createdAt,
          type: 'alert_triggered',
          source: 'prometheus',
          ref: `alert-${input.incident.incidentNumber}-01`,
          summary: `Alert triggered: ${input.incident.serviceName} high error rate threshold exceeded`,
        },
      ],
      hypotheses: (input.hypotheses || []).map((h) => ({
        title: h.title,
        confidence: h.confidence,
        confidenceLabel: h.confidenceLabel || 'model-provided ranking score',
        evidenceIds: h.evidenceIds || [],
        counterEvidenceIds: h.counterEvidenceIds || [],
        nextChecks: h.nextChecks || [],
      })),
      diagnostics: input.diagnostics || [],
      actions: input.actions || [],
      verification: input.verification || [],
      rootCauseStatus: input.rootCauseStatus || 'likely',
      resolution:
        input.resolution ||
        'Simulated remediation action executed and verified against recovery threshold ceilings.',
      followUps: input.followUps || [
        `Tune connection pool size and timeout thresholds on ${input.incident.serviceName}`,
        'Add pre-flight canary health verification for service dependency checks',
      ],
      limitations: input.limitations || [
        'External telemetry metrics were bounded by 15-minute diagnostic time window',
      ],
      runbooks: input.runbooks || [
        {
          id: 'SOP-001',
          version: 1,
          section: 'mitigation',
        },
      ],
      provider: input.provider || {
        used: process.env.OPENROUTER_API_KEY ? 'openrouter' : 'deterministic-engine',
        model: process.env.AI_MODEL || 'anthropic/claude-3.5-sonnet',
        fallbackPath: [],
        aiStatus: 'succeeded',
      },
    };

    return reportData;
  }

  /**
   * Formats the canonical report data as clean GitHub-flavored Markdown.
   */
  public renderMarkdown(data: IncidentReportData, narrativeOverride?: string): string {
    const lines: string[] = [];

    // Header & Banner
    lines.push(`# Post-Incident Report: ${data.incident.number}`);
    lines.push(`**Title:** ${data.incident.title}`);
    lines.push(`**Service:** \`${data.incident.service}\` | **Environment:** \`${data.incident.environment}\` | **Severity:** \`${data.incident.severity}\` | **Status:** \`${data.incident.status}\``);
    lines.push(`**Detected:** ${data.incident.createdAt} | **Resolved:** ${data.incident.resolvedAt || 'In Progress'}`);
    if (data.synthetic) {
      lines.push('');
      lines.push('> [!NOTE]');
      lines.push('> **SYNTHETIC DATA DISCLOSURE:** This incident report represents an engineered diagnostic scenario within the SentinelOps sandbox environment. Zero production or cloud resources were mutated.');
    }
    lines.push('');

    // Executive Summary
    lines.push('## 1. Executive Summary');
    lines.push(narrativeOverride || data.executiveSummary);
    lines.push('');

    // Impact & Detection
    lines.push('## 2. Impact & Detection');
    lines.push(`- **Impact:** ${data.impact}`);
    lines.push(`- **Detection Source:** ${data.detection.source} (\`${data.detection.ruleName}\`)`);
    lines.push('');

    // Authoritative Timeline
    lines.push('## 3. Incident Timeline');
    lines.push('| Timestamp (UTC) | Type | Source | Summary |');
    lines.push('| :--- | :--- | :--- | :--- |');
    for (const event of data.timeline) {
      lines.push(`| ${event.at} | \`${event.type}\` | ${event.source} | ${event.summary} |`);
    }
    lines.push('');

    // Hypotheses & Evidence Evaluation
    lines.push('## 4. Root Cause Hypotheses & Evidence');
    lines.push(`**Root Cause Status:** \`${data.rootCauseStatus.toUpperCase()}\``);
    lines.push('');
    if (data.hypotheses.length === 0) {
      lines.push('*No hypothesis records evaluated.*');
    } else {
      for (const hyp of data.hypotheses) {
        lines.push(`### ${hyp.title}`);
        lines.push(`- **Confidence:** ${(hyp.confidence * 100).toFixed(1)}% (${hyp.confidenceLabel})`);
        lines.push(`- **Supporting Evidence IDs:** ${hyp.evidenceIds.length > 0 ? hyp.evidenceIds.map((id) => `\`${id}\``).join(', ') : 'None'}`);
        if (hyp.counterEvidenceIds && hyp.counterEvidenceIds.length > 0) {
          lines.push(`- **Contradictory Evidence IDs:** ${hyp.counterEvidenceIds.map((id) => `\`${id}\``).join(', ')}`);
        }
        if (hyp.nextChecks && hyp.nextChecks.length > 0) {
          lines.push(`- **Recommended Checks:** ${hyp.nextChecks.join('; ')}`);
        }
        lines.push('');
      }
    }

    // Diagnostics Performed
    lines.push('## 5. Diagnostics Executed');
    if (data.diagnostics.length === 0) {
      lines.push('*No external diagnostic tools executed.*');
    } else {
      lines.push('| Tool | Executed At | Outcome |');
      lines.push('| :--- | :--- | :--- |');
      for (const diag of data.diagnostics) {
        lines.push(`| \`${diag.tool}\` | ${diag.at} | \`${diag.outcome}\` |`);
      }
    }
    lines.push('');

    // Remediation Actions Taken
    lines.push('## 6. Remediation Actions');
    if (data.actions.length === 0) {
      lines.push('*No remediation actions recorded.*');
    } else {
      lines.push('| Action Type | Mode | Status | Approved By | Executed At |');
      lines.push('| :--- | :--- | :--- | :--- | :--- |');
      for (const action of data.actions) {
        lines.push(`| \`${action.type}\` | \`${action.mode}\` | \`${action.status}\` | ${action.approvedBy} | ${action.executedAt} |`);
      }
    }
    lines.push('');

    // Deterministic Verification
    lines.push('## 7. Post-Action Telemetry Verification');
    if (data.verification.length === 0) {
      lines.push('*No post-action verification records available.*');
    } else {
      lines.push('> [!IMPORTANT]');
      lines.push('> Verification requires post-action telemetry samples falling below threshold ceilings. An HTTP 200 OK execution response is explicitly never treated as proof of recovery.');
      lines.push('');
      for (const ver of data.verification) {
        lines.push(`- **Verification Outcome:** \`${ver.result}\``);
        lines.push(`- **Pre-Execution Metrics:** \`${JSON.stringify(ver.pre)}\``);
        lines.push(`- **Post-Execution Metrics:** \`${JSON.stringify(ver.post)}\``);
        lines.push(`- **Threshold Ceilings:** \`${JSON.stringify(ver.thresholds)}\``);
      }
    }
    lines.push('');

    // Resolution & Follow-ups
    lines.push('## 8. Resolution & Follow-Up Actions');
    lines.push(`**Resolution Summary:** ${data.resolution}`);
    lines.push('');
    lines.push('**Action Items:**');
    for (const item of data.followUps) {
      lines.push(`- [ ] ${item}`);
    }
    lines.push('');

    // Data Gaps & Limitations
    lines.push('## 9. Data Gaps & Limitations');
    for (const lim of data.limitations) {
      lines.push(`- ${lim}`);
    }
    lines.push('');

    // Runbooks Consulted
    lines.push('## 10. Runbooks Referenced');
    for (const rb of data.runbooks) {
      lines.push(`- Runbook \`${rb.id}\` (version ${rb.version}) — Section: \`${rb.section}\``);
    }
    lines.push('');

    // Provenance
    lines.push('## 11. AI System Provenance');
    lines.push(`- **Engine Provider:** \`${data.provider.used}\``);
    lines.push(`- **Model:** \`${data.provider.model}\``);
    lines.push(`- **Generation Status:** \`${data.provider.aiStatus}\``);
    lines.push('');
    lines.push('---');
    lines.push('*Report generated by SentinelOps Post-Incident Engine.*');

    return lines.join('\n');
  }

  /**
   * Applies user narrative edits while preserving authoritative facts (Immutability Invariant).
   * Throws HTTP 409 Conflict if optimistic lock version does not match.
   */
  public updateNarrative(currentReport: ReportRecord, updateDto: UpdateReportNarrativeDto, updatedBy: string = 'operator'): ReportRecord {
    // 1. Optimistic Locking Check (Appendix Q.3)
    if (updateDto.version !== currentReport.version) {
      throw new ProblemDetailsError({
        status: 409,
        title: 'Conflict',
        detail: `Report version conflict. Current version is ${currentReport.version}, but version ${updateDto.version} was supplied. Refresh the report before submitting updates.`,
      });
    }

    // 2. Authoritative facts in generatedJson are immutable and cannot be overwritten by client
    const updatedGeneratedJson: IncidentReportData = {
      ...currentReport.generatedJson,
      // Only narrative/user-facing commentary fields can be updated
      executiveSummary: updateDto.executiveSummary ?? currentReport.generatedJson.executiveSummary,
      impact: updateDto.impact ?? currentReport.generatedJson.impact,
      resolution: updateDto.resolution ?? currentReport.generatedJson.resolution,
      followUps: updateDto.followUps ?? currentReport.generatedJson.followUps,
      limitations: updateDto.limitations ?? currentReport.generatedJson.limitations,
      rootCauseStatus: updateDto.rootCauseStatus ?? currentReport.generatedJson.rootCauseStatus,
      // INVARIANT: incident, timeline, diagnostics, actions, verification, hypotheses, synthetic remain unchanged!
    };

    const newVersion = currentReport.version + 1;
    const now = new Date().toISOString();

    const updatedMarkdown = updateDto.narrativeMarkdown ?? this.renderMarkdown(updatedGeneratedJson, updatedGeneratedJson.executiveSummary);

    const updatedReport: ReportRecord = {
      ...currentReport,
      version: newVersion,
      status: updateDto.status ?? currentReport.status,
      executiveSummary: updatedGeneratedJson.executiveSummary,
      impact: updatedGeneratedJson.impact,
      rootCauseStatus: updatedGeneratedJson.rootCauseStatus,
      resolution: updatedGeneratedJson.resolution,
      followUps: updatedGeneratedJson.followUps,
      limitations: updatedGeneratedJson.limitations,
      generatedJson: updatedGeneratedJson,
      narrativeMarkdown: updatedMarkdown,
      updatedBy,
      updatedAt: now,
    };

    return updatedReport;
  }
}

