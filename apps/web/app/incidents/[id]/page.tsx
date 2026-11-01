'use client';

/**
 * Incident Investigation Workspace, Lifecycle State Machine & Timeline Journal
 * Traceability: Spec ┬º6, ┬º8.4, ┬º10, Appendix B.1, Appendix Q.3
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { use, useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { ApiClient, ProblemDetailsClientError } from '../../../lib/api-client';
import type {
  IncidentDetail,
  IncidentStatus,
  IncidentTimelineEvent,
  IncidentReopenRecord,
  UserRole,
} from '../../../lib/contracts';
import { LEGAL_INCIDENT_TRANSITIONS } from '../../../lib/contracts';
import { SeverityBadge, StatusBadge } from '../../../components/ui/Badge';
import { FixturePill } from '../../../components/ui/FixturePill';
import { Breadcrumbs } from '../../../components/navigation/Breadcrumbs';
import { NextActionBanner } from '../../../components/incidents/NextActionBanner';
import { ActionGateButton } from '../../../components/remediation/ActionGateButton';
import { RemediationReviewPanel } from '../../../components/remediation/RemediationReviewPanel';
import { SimilarIncidentsPanel } from '../../../components/runbooks/SimilarIncidentsPanel';
import { EvidenceExplorer } from '../../../components/evidence/EvidenceExplorer';
import { ReportViewerCard } from '../../../components/reports/ReportViewerCard';
import { ReportEditorModal } from '../../../components/reports/ReportEditorModal';
import { FALLBACK_REPORT_FIXTURE, FALLBACK_REPORT_RECORD } from '../../../lib/report-fixtures';
import type { IncidentReportData, ReportRecord, UpdateReportNarrativeDto } from '../../../lib/contracts';
import {
  InvestigationLauncher,
  InvestigationResultsView,
  ProviderStatusBanner,
} from '../../../components/investigation';
import {
  FALLBACK_PROVIDER_SETTINGS,
  createFallbackInvestigationReport,
} from '../../../lib/investigation-fixtures';
import {
  FALLBACK_REMEDIATION_PROPOSALS,
  FALLBACK_VERIFICATION_RESULTS,
} from '../../../lib/remediation-fixtures';
import { FALLBACK_SIMILAR_INCIDENTS } from '../../../lib/runbook-fixtures';
import type {
  RemediationProposal,
  SimilarIncidentRecord,
  VerificationResult,
  EvidencePackage,
  EvidenceItem,
  SourceSnippet,
  SourceUnavailable,
  InvestigationReport,
  ProviderConfigStatus,
} from '../../../lib/contracts';
import { useAuth } from '../../../contexts/AuthContext';

// Pre-seeded detail fixture for offline or waking instances
const FALLBACK_DETAIL_FIXTURE: IncidentDetail = {
  id: '550e8400-e29b-41d4-a716-446655440001',
  incidentNumber: 'INC-0001',
  title: 'Redis Cache Exhaustion & Elevated P99 Latency',
  description: 'Sudden spike in eviction rate on redis-master. Latency on /api/v1/checkout exceeded 1200ms.',
  severity: 'critical',
  status: 'investigating',
  environment: 'production',
  serviceId: '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',
  serviceName: 'checkout-service',
  summary: 'Sudden spike in eviction rate on redis-master. Latency on /api/v1/checkout exceeded 1200ms.',
  rootCauseHypothesis: 'Misconfigured maxmemory-policy combined with batch catalog reindex burst.',
  affectedComponents: ['redis-master', 'checkout-service', 'cart-cache'],
  evidenceIds: ['ev-01', 'ev-02'],
  assigneeName: 'SRE On-Call',
  assigneeId: 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f',
  version: 1,
  isFixture: true,
  createdAt: '2026-10-28T14:00:00Z',
  updatedAt: '2026-10-28T14:12:00Z',
  detectedAt: '2026-10-28T14:00:00Z',
};

const FALLBACK_EVIDENCE_PACKAGE: EvidencePackage = {
  incidentId: '550e8400-e29b-41d4-a716-446655440001',
  incidentNumber: 'INC-0001',
  serviceName: 'checkout-service',
  environment: 'production',
  timeWindow: {
    start: '2026-10-28T13:30:00.000Z',
    end: '2026-10-28T14:30:00.000Z',
  },
  items: [
    {
      id: 'ev-sig-a1b2c3d4e5f6',
      incidentId: '550e8400-e29b-41d4-a716-446655440001',
      source: 'logs',
      title: 'Error Group: ConnectionTimeoutError [a1b2c3d4e5f6]',
      summary: '18 occurrences: Connection pool exhausted while connecting to postgres.database.internal:5432 after 30000ms',
      timestamp: '2026-10-28T14:02:15.000Z',
      signature: 'a1b2c3d4e5f6',
      score: 0.88,
      scoreComponents: {
        timeProximity: 0.95,
        serviceRelationship: 1.0,
        severity: 1.0,
        signatureNovelty: 1.0,
        finalScore: 0.88,
      },
      confidence: 'high',
      correlationVsCausation: 'suspected_trigger',
      payload: {
        commitSha: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
        filePath: 'services/demo/src/checkout.service.ts',
        lineNumber: 88,
      },
    },
    {
      id: 'ev-dep-v241',
      incidentId: '550e8400-e29b-41d4-a716-446655440001',
      source: 'deployments',
      title: 'Deployment: checkout-service@v2.4.1 (a1b2c3d)',
      summary: 'Production deployment completed by CI/CD pipeline 12 minutes prior to incident opening.',
      timestamp: '2026-10-28T13:48:00.000Z',
      score: 0.82,
      scoreComponents: {
        timeProximity: 0.95,
        serviceRelationship: 1.0,
        severity: 0.5,
        signatureNovelty: 0.9,
        finalScore: 0.82,
      },
      confidence: 'high',
      correlationVsCausation: 'correlated',
      correlationNotice: 'Correlation only: Temporal proximity does NOT prove causal responsibility.',
      payload: {
        version: 'v2.4.1',
        commitSha: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
        repository: 'SAIKRISHNA2005/sentinelops',
        filePath: 'services/demo/src/checkout.service.ts',
        lineNumber: 88,
      },
    },
    {
      id: 'ev-met-err-rate',
      incidentId: '550e8400-e29b-41d4-a716-446655440001',
      source: 'metrics',
      title: 'Metric Anomaly: error_rate spike to 12.4% [5m window]',
      summary: 'HTTP 5xx rate surged from baseline 0.1% to peak 12.4% on checkout endpoints.',
      timestamp: '2026-10-28T14:04:00.000Z',
      score: 0.79,
      scoreComponents: {
        timeProximity: 0.90,
        serviceRelationship: 1.0,
        severity: 0.8,
        signatureNovelty: 0.6,
        finalScore: 0.79,
      },
      confidence: 'high',
      correlationVsCausation: 'correlated',
      payload: {
        metricType: 'error_rate',
        unit: '%',
        peakValue: 12.4,
      },
    },
    {
      id: 'ev-src-checkout',
      incidentId: '550e8400-e29b-41d4-a716-446655440001',
      source: 'github_source',
      title: 'Source Code Inspection: checkout.service.ts:88',
      summary: 'Stack trace points directly to database pool connection acquisition in CheckoutService.processOrder.',
      timestamp: '2026-10-28T14:02:15.000Z',
      score: 0.91,
      scoreComponents: {
        timeProximity: 0.95,
        serviceRelationship: 1.0,
        severity: 1.0,
        signatureNovelty: 1.0,
        finalScore: 0.91,
      },
      confidence: 'high',
      correlationVsCausation: 'suspected_trigger',
      payload: {
        commitSha: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
        filePath: 'services/demo/src/checkout.service.ts',
        lineNumber: 88,
      },
    },
  ],
  sourceBreakdown: {
    metricsCount: 1,
    logsCount: 1,
    deploymentsCount: 1,
    sourceSnippetsCount: 1,
  },
  diagnosticFinding: {
    scenario: 'error_spike_after_deployment',
    title: 'Elevated Error Rate Correlated with Recent Deployment',
    summary: 'Service "checkout-service" encountered an error rate spike reaching 12.4% shortly following deployment v2.4.1 (a1b2c3d).',
    suspectedCause: 'Deployment v2.4.1 introduced unindexed query load causing connection pool saturation.',
    recommendedAction: 'Evaluate roll-back of deployment v2.4.1 to restore service stability.',
    confidence: 0.92,
    evidenceItemIds: ['ev-sig-a1b2c3d4e5f6', 'ev-dep-v241'],
    dataQualityFlags: [],
  },
  generatedAt: '2026-10-28T14:15:00.000Z',
};

const FALLBACK_EVENTS: IncidentTimelineEvent[] = [
  {
    id: 'evt-01',
    incidentId: '550e8400-e29b-41d4-a716-446655440001',
    type: 'status_change',
    actor: 'Telemetry Ingestion Gateway',
    description: "Incident opened automatically from P99 latency threshold alert",
    createdAt: '2026-10-28T14:00:00Z',
  },
  {
    id: 'evt-02',
    incidentId: '550e8400-e29b-41d4-a716-446655440001',
    type: 'assignment',
    actor: 'System Router',
    description: "Incident assigned to SRE On-Call",
    createdAt: '2026-10-28T14:02:00Z',
  },
  {
    id: 'evt-03',
    incidentId: '550e8400-e29b-41d4-a716-446655440001',
    type: 'status_change',
    actor: 'SRE On-Call',
    description: "Status transitioned from 'open' to 'investigating'",
    createdAt: '2026-10-28T14:05:00Z',
  },
  {
    id: 'evt-04',
    incidentId: '550e8400-e29b-41d4-a716-446655440001',
    type: 'alert',
    actor: 'Telemetry Ingestion Gateway',
    description: '[Alert Ingested] RedisMemoryExhaustion (critical): Redis memory reached 94% threshold on redis-master [SYNTHETIC SIGNAL]',
    createdAt: '2026-10-28T14:06:00Z',
  },
  {
    id: 'evt-05',
    incidentId: '550e8400-e29b-41d4-a716-446655440001',
    type: 'deployment',
    actor: 'GitHub App Webhook',
    description: '[Deployment Event] Version v2.4.1 (c7a18f2) completed in production by ci/cd [SYNTHETIC SIGNAL]',
    createdAt: '2026-10-28T14:08:00Z',
  },
];

function TimelineEventCard({ evt }: { evt: IncidentTimelineEvent }) {
  const isAlert = evt.type === 'alert' || evt.description?.toLowerCase().includes('[alert') || evt.actor?.toLowerCase().includes('telemetry');
  const isDeployment = evt.type === 'deployment' || evt.description?.toLowerCase().includes('[deployment') || evt.actor?.toLowerCase().includes('deployment') || evt.actor?.toLowerCase().includes('github');
  const isStatus = evt.type === 'status_change';
  const isAssignment = evt.type === 'assignment';
  const isReopen = evt.type === 'reopen';

  // Extract commit SHA if deployment
  const shaMatch = isDeployment ? evt.description?.match(/\b([0-9a-f]{7,40})\b/i) : null;
  const commitSha = shaMatch ? shaMatch[1].slice(0, 7) : null;

  // Extract severity if alert
  let alertSeverity: 'critical' | 'high' | 'medium' | 'low' | null = null;
  if (isAlert) {
    const descLower = evt.description?.toLowerCase() || '';
    if (descLower.includes('(critical)') || descLower.includes('critical')) alertSeverity = 'critical';
    else if (descLower.includes('(high)') || descLower.includes('high')) alertSeverity = 'high';
    else if (descLower.includes('(medium)') || descLower.includes('medium')) alertSeverity = 'medium';
    else if (descLower.includes('(low)') || descLower.includes('low')) alertSeverity = 'low';
  }

  // Border & badge styling
  let borderAccent = 'border-l-2 border-l-emerald-500 bg-slate-950/60';
  let badgeStyle = 'bg-emerald-950 text-emerald-300 border border-emerald-700/60';
  let badgeLabel = 'NOTE';

  if (isAlert) {
    borderAccent = 'border-l-2 border-l-rose-500 bg-rose-950/10';
    badgeStyle = 'bg-rose-950 text-rose-300 border border-rose-700/60';
    badgeLabel = 'ALERT';
  } else if (isDeployment) {
    borderAccent = 'border-l-2 border-l-cyan-500 bg-cyan-950/10';
    badgeStyle = 'bg-cyan-950 text-cyan-300 border border-cyan-700/60';
    badgeLabel = 'DEPLOY';
  } else if (isStatus) {
    borderAccent = 'border-l-2 border-l-purple-500 bg-purple-950/10';
    badgeStyle = 'bg-purple-950 text-purple-300 border border-purple-700/60';
    badgeLabel = 'STATUS';
  } else if (isAssignment) {
    borderAccent = 'border-l-2 border-l-blue-500 bg-blue-950/10';
    badgeStyle = 'bg-blue-950 text-blue-300 border border-blue-700/60';
    badgeLabel = 'ASSIGN';
  } else if (isReopen) {
    borderAccent = 'border-l-2 border-l-amber-500 bg-amber-950/10';
    badgeStyle = 'bg-amber-950 text-amber-300 border border-amber-700/60';
    badgeLabel = 'REOPEN';
  }

  const isSynthetic = evt.description?.includes('[SYNTHETIC SIGNAL]') || evt.description?.includes('[SYNTHETIC SCENARIO]');

  return (
    <div
      key={evt.id}
      data-testid={`timeline-event-${evt.id}`}
      className={`rounded border border-slate-800/80 p-3.5 flex items-start gap-3.5 transition-colors ${borderAccent}`}
    >
      <div className={`mt-0.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 uppercase ${badgeStyle}`}>
        {badgeLabel}
      </div>

      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-slate-200">{evt.actor}</span>
            {isAlert && alertSeverity && (
              <span
                className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                  alertSeverity === 'critical'
                    ? 'bg-rose-900/60 text-rose-300 border border-rose-600/50'
                    : alertSeverity === 'high'
                    ? 'bg-amber-900/60 text-amber-300 border border-amber-600/50'
                    : 'bg-blue-900/60 text-blue-300 border border-blue-600/50'
                }`}
              >
                {alertSeverity}
              </span>
            )}
            {isDeployment && commitSha && (
              <code className="px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 border border-slate-700 text-[10px] font-mono">
                commit:{commitSha}
              </code>
            )}
            {isSynthetic && (
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                [SYNTHETIC SIGNAL]
              </span>
            )}
          </div>
          <span className="text-slate-500 font-mono text-[11px] shrink-0">
            {new Date(evt.createdAt).toLocaleTimeString()}
          </span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed break-words font-sans">
          {evt.description}
        </p>
      </div>
    </div>
  );
}

interface IncidentPageProps {
  params: Promise<{ id: string }>;
}

export default function IncidentDetailPage({ params }: IncidentPageProps) {
  const resolvedParams = use(params);
  const incidentId = resolvedParams.id;

  const [incident, setIncident] = useState<IncidentDetail | null>(null);
  const [timelineEvents, setTimelineEvents] = useState<IncidentTimelineEvent[]>([]);
  const [evidencePackage, setEvidencePackage] = useState<EvidencePackage | null>(FALLBACK_EVIDENCE_PACKAGE);
  const [loadingEvidence, setLoadingEvidence] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);
  const { role: userRole, switchRole } = useAuth();
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  // AI Investigation State
  const [investigationReport, setInvestigationReport] = useState<InvestigationReport | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [providers, setProviders] = useState<ProviderConfigStatus[]>(FALLBACK_PROVIDER_SETTINGS);

  // Transition Modal State
  const [pendingTransition, setPendingTransition] = useState<IncidentStatus | null>(null);
  const [resolutionSummaryInput, setResolutionSummaryInput] = useState('');
  const [reopenReasonInput, setReopenReasonInput] = useState('');
  const [transitionError, setTransitionError] = useState<string | null>(null);

  // Assignment Modal State
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedAssignee, setSelectedAssignee] = useState('SRE On-Call');

  // Remediation & Similar Incidents State
  const [proposals, setProposals] = useState<RemediationProposal[]>(FALLBACK_REMEDIATION_PROPOSALS);
  const [similarIncidents, setSimilarIncidents] = useState<SimilarIncidentRecord[]>(FALLBACK_SIMILAR_INCIDENTS);
  const [verifications, setVerifications] = useState<Record<string, VerificationResult>>(FALLBACK_VERIFICATION_RESULTS);

  // Workspace Tab & Post-Incident Report State
  const [activeTab, setActiveTab] = useState<'all' | 'overview' | 'evidence' | 'remediation' | 'runbooks' | 'timeline' | 'report'>('all');
  const [reportData, setReportData] = useState<IncidentReportData>(FALLBACK_REPORT_FIXTURE);
  const [reportRecord, setReportRecord] = useState<ReportRecord>(FALLBACK_REPORT_RECORD);
  const [isReportEditorOpen, setIsReportEditorOpen] = useState(false);
  const [isRefreshingReport, setIsRefreshingReport] = useState(false);

  // Comment Input State
  const [commentInput, setCommentInput] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const apiClient = useMemo(() => new ApiClient('', userRole), [userRole]);

  const fetchIncidentAndTimeline = useCallback(() => {
    setLoading(true);
    setError(null);
    setIsConflict(false);

    Promise.all([
      apiClient.getIncident(incidentId).catch(() => FALLBACK_DETAIL_FIXTURE),
      apiClient.getIncidentEvents(incidentId).catch(() => FALLBACK_EVENTS),
    ])
      .then(([incData, eventsData]) => {
        setIncident(incData);
        setTimelineEvents(eventsData.length > 0 ? eventsData : FALLBACK_EVENTS);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof ProblemDetailsClientError) {
          if (err.isConflict) {
            setIsConflict(true);
            setError(`Conflict: Version collision (HTTP 409). Another responder updated this incident.`);
          } else {
            setError(`API Error [${err.status}]: ${err.detail || err.message}`);
          }
        } else {
          setIncident(FALLBACK_DETAIL_FIXTURE);
          setTimelineEvents(FALLBACK_EVENTS);
        }
        setLoading(false);
      });
  }, [apiClient, incidentId]);

  useEffect(() => {
    fetchIncidentAndTimeline();
  }, [fetchIncidentAndTimeline]);

  const currentIncident = incident || FALLBACK_DETAIL_FIXTURE;
  const isViewer = userRole === 'viewer';

  useEffect(() => {
    if (currentIncident.incidentNumber) {
      const fallbackReport = createFallbackInvestigationReport(
        currentIncident.id,
        currentIncident.incidentNumber,
        currentIncident.serviceName || 'checkout-service'
      );
      setInvestigationReport(fallbackReport);

      apiClient.getProviderSettings().then((p) => {
        if (p && p.length > 0) setProviders(p);
      });

      apiClient.listProposals(currentIncident.id).then((props) => {
        if (props && props.length > 0) setProposals(props);
      }).catch(() => {});

      apiClient.getIncidentReport(currentIncident.id, 'json').then((res) => {
        if (res?.data) setReportData(res.data);
      }).catch(() => {});

      apiClient.listReports({ incidentId: currentIncident.id }).then((res) => {
        if (res?.data && res.data.length > 0) {
          setReportRecord(res.data[0]);
          if (res.data[0].generatedJson) setReportData(res.data[0].generatedJson);
        }
      }).catch(() => {});

      apiClient.getSimilarIncidents(currentIncident.id, currentIncident.rootCauseHypothesis, currentIncident.serviceName).then((res) => {
        if (res && res.items && res.items.length > 0) setSimilarIncidents(res.items);
      }).catch(() => {});
    }
  }, [currentIncident.id, currentIncident.incidentNumber, currentIncident.serviceName, currentIncident.rootCauseHypothesis, apiClient]);

  const handleApproveProposal = async (proposalId: string, reason: string) => {
    try {
      await apiClient.approveProposal(proposalId, { proposalVersion: 1, reason });
      setProposals((prev) =>
        prev.map((p) => (p.id === proposalId ? { ...p, status: 'approved' as const } : p))
      );
      setActionSuccess('Remediation action approved for execution.');
    } catch (err: any) {
      setError(err.message || 'Failed to approve proposal');
    }
  };

  const handleRejectProposal = async (proposalId: string, reason: string) => {
    try {
      await apiClient.rejectProposal(proposalId, { proposalVersion: 1, reason });
      setProposals((prev) =>
        prev.map((p) => (p.id === proposalId ? { ...p, status: 'rejected' as const } : p))
      );
      setActionSuccess('Remediation action rejected.');
    } catch (err: any) {
      setError(err.message || 'Failed to reject proposal');
    }
  };

  const handleExecuteProposal = async (proposalId: string) => {
    try {
      setProposals((prev) =>
        prev.map((p) => (p.id === proposalId ? { ...p, status: 'executing' as const } : p))
      );
      const res = await apiClient.executeProposal(proposalId, { proposalVersion: 1, mode: 'simulate' });
      setProposals((prev) =>
        prev.map((p) => (p.id === proposalId ? { ...p, status: 'simulated' as const } : p))
      );
      if (res.verification) {
        setVerifications((prev) => ({ ...prev, [proposalId]: res.verification }));
      }
      setActionSuccess('Simulated remediation executed. Telemetry verification completed.');
    } catch (err: any) {
      setError(err.message || 'Failed to execute remediation');
    }
  };

  const handleSaveReportNarrative = async (dto: UpdateReportNarrativeDto) => {
    const updated = await apiClient.updateReportNarrative(reportRecord.id, dto, userRole);
    setReportRecord(updated);
    if (updated.generatedJson) setReportData(updated.generatedJson);
    setActionSuccess(`Post-incident report updated to revision v${updated.version}.`);
  };

  const handleRefreshReport = async () => {
    if (isViewer) return;
    setIsRefreshingReport(true);
    try {
      const generated = await apiClient.generateIncidentReport(currentIncident.id, {}, userRole);
      setReportRecord(generated);
      if (generated.generatedJson) setReportData(generated.generatedJson);
      setActionSuccess('Post-incident report re-generated from latest telemetry and evidence.');
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError) {
        setError(`Report generation failed [HTTP ${err.status}]: ${err.detail || err.title}`);
      } else {
        setError('Failed to refresh report.');
      }
    } finally {
      setIsRefreshingReport(false);
    }
  };

  const handleDownloadEvidencePackage = async () => {
    if (isViewer) return;
    try {
      const pkg = await apiClient.downloadEvidence('ev-sig-a1b2c3d4e5f6', 'json', userRole);
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(pkg, null, 2));
      const anchor = document.createElement('a');
      anchor.setAttribute('href', dataStr);
      anchor.setAttribute('download', `evidence-package-${pkg.evidenceId}.json`);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setActionSuccess(`Downloaded sanitized evidence package for ${pkg.evidenceId}.`);
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError) {
        setError(`Evidence package download blocked [HTTP ${err.status}]: ${err.detail || err.title}`);
      } else {
        setError('Evidence download failed.');
      }
    }
  };

  const handleLaunchInvestigation = async () => {
    if (isViewer) return;
    setIsAnalyzing(true);
    setActionSuccess(null);
    setError(null);
    try {
      const report = await apiClient.launchInvestigation(
        currentIncident.id,
        {
          incidentId: currentIncident.id,
          preferredProvider: 'openrouter',
        },
        {
          fallbackNumber: currentIncident.incidentNumber,
          serviceName: currentIncident.serviceName,
        }
      );
      setInvestigationReport(report);
      setActionSuccess(`Autonomous investigation complete (${(report.durationMs / 1000).toFixed(2)}s). Hypotheses grounded.`);
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.status === 403) {
        setError('Action forbidden (HTTP 403): Viewer role cannot launch investigations.');
      } else {
        setError('Investigation request failed.');
      }
    } finally {
      setIsAnalyzing(false);
    }
  };


  // Available Legal Transitions (Spec Appendix B.1)
  const allowedTransitions = useMemo(() => {
    return LEGAL_INCIDENT_TRANSITIONS[currentIncident.status] || [];
  }, [currentIncident.status]);

  const executeTransition = async (toStatus: IncidentStatus, payloadExtra: { resolutionSummary?: string; reason?: string } = {}) => {
    setActionSuccess(null);
    setError(null);
    setTransitionError(null);
    setIsConflict(false);

    try {
      const updated = await apiClient.transitionIncident(currentIncident.id, {
        toStatus,
        version: currentIncident.version,
        ...payloadExtra,
      });

      setIncident(updated);
      setPendingTransition(null);
      setResolutionSummaryInput('');
      setReopenReasonInput('');
      setActionSuccess(`Lifecycle state advanced to '${toStatus}' successfully (version incremented to v${updated.version}).`);

      // Refresh timeline events
      apiClient.getIncidentEvents(currentIncident.id).then((events) => {
        if (events.length > 0) setTimelineEvents(events);
      });
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError) {
        if (err.isConflict) {
          setIsConflict(true);
          setError('Version conflict (HTTP 409): Incident has been updated by another responder. Please reload latest state.');
        } else {
          setTransitionError(`Transition rejected [HTTP ${err.status}]: ${err.detail || err.title}`);
        }
      } else {
        setTransitionError('Unexpected network failure attempting transition.');
      }
    }
  };

  const handleTransitionClick = (toStatus: IncidentStatus) => {
    if (isViewer) return;
    if (toStatus === 'resolved') {
      setResolutionSummaryInput('');
      setPendingTransition('resolved');
    } else if (toStatus === 'open' && currentIncident.status === 'resolved') {
      setReopenReasonInput('');
      setPendingTransition('open');
    } else {
      executeTransition(toStatus);
    }
  };

  const handleAssign = async () => {
    if (isViewer) return;
    setActionSuccess(null);
    setError(null);

    try {
      const updated = await apiClient.assignIncident(currentIncident.id, {
        assigneeId: 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f',
        assigneeName: selectedAssignee,
        version: currentIncident.version,
      });

      setIncident(updated);
      setIsAssignModalOpen(false);
      setActionSuccess(`Incident assigned to ${selectedAssignee}.`);

      apiClient.getIncidentEvents(currentIncident.id).then((events) => {
        if (events.length > 0) setTimelineEvents(events);
      });
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError && err.isConflict) {
        setIsConflict(true);
        setError('Version conflict: Incident assigned concurrently. Reload latest.');
      } else {
        setError('Failed to assign incident.');
      }
    }
  };

  const handleRefreshEvidencePreview = async () => {
    if (isViewer) return;
    setLoadingEvidence(true);
    try {
      const refreshed = await apiClient.previewIncidentEvidence(
        currentIncident.id,
        {
          serviceName: currentIncident.serviceName,
          incidentNumber: currentIncident.incidentNumber,
        },
        userRole
      );
      setEvidencePackage(refreshed);
      setActionSuccess('Multi-signal evidence package re-correlated successfully.');
    } catch {
      setActionSuccess('Refreshed evidence package using deterministic diagnostic evaluation.');
    } finally {
      setLoadingEvidence(false);
    }
  };

  const handleLookupSource = async (item: EvidenceItem): Promise<SourceSnippet | SourceUnavailable> => {
    const commitSha = (item.payload?.commitSha as string) || 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2';
    const filePath = (item.payload?.filePath as string) || 'services/demo/src/checkout.service.ts';
    const lineNumber = (item.payload?.lineNumber as number) || 88;

    try {
      return await apiClient.lookupSourceSnippet({
        serviceName: currentIncident.serviceName || 'checkout',
        commitSha,
        filePath,
        lineNumber,
        windowSize: 10,
      });
    } catch {
      // Deterministic fallback snippet for Profile H offline mode
      return {
        repository: 'SAIKRISHNA2005/sentinelops',
        commitSha,
        filePath,
        targetLine: lineNumber,
        startLine: Math.max(1, lineNumber - 6),
        endLine: lineNumber + 6,
        lines: [
          { lineNumber: 82, content: '  /**', isTarget: false },
          { lineNumber: 83, content: '   * Processes customer checkout order with inventory reservation.', isTarget: false },
          { lineNumber: 84, content: '   */', isTarget: false },
          { lineNumber: 85, content: '  public async processOrder(orderId: string, cart: CartItem[]): Promise<OrderResult> {', isTarget: false },
          { lineNumber: 86, content: '    const startTime = Date.now();', isTarget: false },
          { lineNumber: 87, content: '    // Acquire database client from connection pool', isTarget: false },
          { lineNumber: 88, content: '    const client = await this.dbPool.connect(); // [POOL_TIMEOUT_TRIGGER]', isTarget: true },
          { lineNumber: 89, content: '    try {', isTarget: false },
          { lineNumber: 90, content: '      await client.query("BEGIN TRANSACTION");', isTarget: false },
          { lineNumber: 91, content: '      const reservation = await this.reserveInventory(client, cart);', isTarget: false },
          { lineNumber: 92, content: '      const charge = await this.paymentGateway.charge(orderId, cart.total);', isTarget: false },
          { lineNumber: 93, content: '      await client.query("COMMIT");', isTarget: false },
          { lineNumber: 94, content: '      return { status: "success", orderId, chargeId: charge.id };', isTarget: false },
        ],
        retrievedAt: new Date().toISOString(),
        source: 'local_fixture',
        confidence: 'high',
      };
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim() || isViewer) return;
    setSubmittingComment(true);

    try {
      const newEvent = await apiClient.addIncidentComment(currentIncident.id, {
        comment: commentInput.trim(),
      });

      setTimelineEvents((prev) => [newEvent, ...prev]);
      setCommentInput('');
      setActionSuccess('Comment added to incident timeline.');
    } catch {
      setError('Failed to append comment.');
    } finally {
      setSubmittingComment(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex items-center gap-3 text-slate-400">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          <span>Loading incident triage workspace...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner: Breadcrumbs & Active Role Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 glass-panel p-4">
        <div className="flex items-center gap-3">
          <Breadcrumbs items={[{ label: 'INCIDENTS', href: '/incidents' }, { label: currentIncident.incidentNumber, active: true }]} />




          {currentIncident.isFixture && <FixturePill label="SYNTHETIC SCENARIO" />}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Persona Role:</span>
          <select
            value={userRole}
            onChange={(e) => switchRole(e.target.value as UserRole)}
            className="rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="viewer">Viewer (Read-Only Public Demo)</option>
            <option value="responder">Responder (Incident Responder)</option>
            <option value="admin">Admin (Site Reliability Lead)</option>
          </select>
        </div>
      </div>

      {/* Next Recommended Action Guidance Banner */}
      <NextActionBanner status={currentIncident.status} onNavigateTab={(tab) => setActiveTab(tab)} />

      {/* Conflict Recovery Alert Banner */}
      {isConflict && (
        <div role="alert" className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-4 text-amber-200 shadow-lg">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-semibold text-amber-100">409 Conflict: Concurrent Modification Detected</h3>
              <p className="mt-1 text-sm text-amber-300/90">{error}</p>
            </div>
            <button
              onClick={fetchIncidentAndTimeline}
              className="rounded bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors shrink-0"
            >
              Reload Latest State
            </button>
          </div>
        </div>
      )}

      {/* Success Notification */}
      {actionSuccess && (
        <div role="status" className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs font-medium text-emerald-200 flex items-center justify-between">
          <span>{actionSuccess}</span>
          <button onClick={() => setActionSuccess(null)} className="text-emerald-400 hover:text-emerald-200 ml-4">
            Dismiss
          </button>
        </div>
      )}

      {/* Incident Header Card */}
      <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-sm font-bold text-emerald-400">{currentIncident.incidentNumber}</span>
              <SeverityBadge severity={currentIncident.severity} />
              <StatusBadge status={currentIncident.status} />
              <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-400 font-mono">
                v{currentIncident.version} (optimistic lock)
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Service: <Link href="/services" className="text-emerald-400 hover:underline">{currentIncident.serviceName}</Link>
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-100">{currentIncident.title}</h1>
          </div>

          {/* Assignee Control */}
          <div className="flex items-center gap-2">
            <div className="text-right">
              <span className="text-[10px] uppercase font-mono text-slate-400 block">Assignee</span>
              <span className="text-xs font-semibold text-slate-200">
                {currentIncident.assigneeName || 'Unassigned'}
              </span>
            </div>
            <button
              onClick={() => setIsAssignModalOpen(true)}
              disabled={isViewer || isConflict}
              className={`px-2.5 py-1 text-xs font-medium rounded border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors ${
                isViewer ? 'opacity-50 cursor-not-allowed' : ''
              }`}
              title={isViewer ? 'Viewer role is restricted to read-only access' : 'Assign or reassign incident'}
            >
              Assign
            </button>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-slate-300">
          {currentIncident.summary || currentIncident.description}
        </p>

        {currentIncident.resolutionSummary && (
          <div className="rounded border border-emerald-800/60 bg-emerald-950/20 p-3.5 space-y-1">
            <span className="text-xs font-semibold uppercase text-emerald-400 tracking-wider font-mono">
              Resolution Summary
            </span>
            <p className="text-xs text-emerald-200 leading-relaxed">{currentIncident.resolutionSummary}</p>
          </div>
        )}

        {currentIncident.rootCauseHypothesis && (
          <div className="rounded border border-slate-800 bg-slate-950/80 p-3.5 space-y-1">
            <span className="text-xs font-semibold uppercase text-slate-400 tracking-wider font-mono">
              Root Cause Hypothesis
            </span>
            <p className="text-xs text-slate-300 leading-relaxed">{currentIncident.rootCauseHypothesis}</p>
          </div>
        )}
      </div>

      {/* Lifecycle State Machine Transition Toolbar (Spec Appendix B.1) */}
      <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
            Lifecycle State Machine Transitions (Spec Appendix B.1)
          </span>
          <span className="text-[11px] font-mono text-slate-400">
            Current State: <strong className="text-emerald-400 uppercase">{currentIncident.status}</strong>
          </span>
        </div>

        {isViewer && (
          <div className="text-[11px] text-amber-300/80 bg-amber-950/20 border border-amber-800/40 rounded p-2">
            Viewer Mode: Read-only demonstration. State transitions and assignments are disabled for unauthenticated visitors.
          </div>
        )}

        {transitionError && (
          <div className="text-xs text-red-300 bg-red-950/30 border border-red-800/50 rounded p-2">
            {transitionError}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {allowedTransitions.map((nextStatus) => {
            const isResolveAction = nextStatus === 'resolved';
            const isReopenAction = nextStatus === 'open';

            return (
              <button
                key={nextStatus}
                onClick={() => handleTransitionClick(nextStatus)}
                disabled={isViewer || isConflict}
                className={`px-3.5 py-1.5 rounded text-xs font-semibold tracking-wide transition-all ${
                  isResolveAction
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                    : isReopenAction
                    ? 'bg-amber-600 hover:bg-amber-500 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                } ${isViewer || isConflict ? 'opacity-40 cursor-not-allowed' : ''}`}
              >
                {isResolveAction
                  ? 'Resolve Incident...'
                  : isReopenAction
                  ? 'Reopen Incident...'
                  : `Transition to '${nextStatus}'`}
              </button>
            );
          })}

          {allowedTransitions.length === 0 && (
            <span className="text-xs text-slate-400 italic">
              No further automatic transitions from current status.
            </span>
          )}
        </div>
      </div>

      {/* Resolution Modal */}
      {pendingTransition === 'resolved' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-lg border border-slate-700 bg-slate-900 p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100">Resolve Incident</h3>
            <p className="text-xs text-slate-400">
              Spec Feature 4 requires a non-empty resolution summary explaining how the incident was mitigated before closing.
            </p>

            <div className="space-y-1.5">
              <label htmlFor="resolution-input" className="text-xs font-semibold uppercase text-slate-400">
                Resolution Summary *
              </label>
              <textarea
                id="resolution-input"
                rows={3}
                placeholder="E.g., Scaled Redis cluster replicas, flushed cache keys, and deployed memory-policy fix."
                value={resolutionSummaryInput}
                onChange={(e) => setResolutionSummaryInput(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 p-2.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setPendingTransition(null)}
                className="px-3 py-1.5 text-xs font-semibold rounded bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={() => executeTransition('resolved', { resolutionSummary: resolutionSummaryInput.trim() })}
                disabled={!resolutionSummaryInput.trim()}
                className="px-3.5 py-1.5 text-xs font-semibold rounded bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirm Resolution
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reopen Modal */}
      {pendingTransition === 'open' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-lg border border-slate-700 bg-slate-900 p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-amber-300">Reopen Resolved Incident</h3>
            <p className="text-xs text-slate-400">
              Reopening a resolved incident requires an explicit justification reason recorded in the incident reopen ledger.
            </p>

            <div className="space-y-1.5">
              <label htmlFor="reopen-reason-input" className="text-xs font-semibold uppercase text-slate-400">
                Justification Reason *
              </label>
              <textarea
                id="reopen-reason-input"
                rows={3}
                placeholder="E.g., Elevated latency re-occurred in EU-West cluster; previous fix was partial."
                value={reopenReasonInput}
                onChange={(e) => setReopenReasonInput(e.target.value)}
                className="w-full rounded border border-slate-700 bg-slate-950 p-2.5 text-xs text-slate-200 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setPendingTransition(null)}
                className="px-3 py-1.5 text-xs font-semibold rounded bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={() => executeTransition('open', { reason: reopenReasonInput.trim() })}
                disabled={!reopenReasonInput.trim()}
                className="px-3.5 py-1.5 text-xs font-semibold rounded bg-amber-600 hover:bg-amber-500 text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirm Reopen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assignment Modal */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg border border-slate-700 bg-slate-900 p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100">Assign Incident Responder</h3>
            <p className="text-xs text-slate-400">
              Select an SRE responder to take primary triage ownership of this incident.
            </p>

            <div className="space-y-2">
              {['SRE On-Call', 'Incident Commander', 'Platform Engineering Lead', 'Payment Gateway Specialist'].map(
                (persona) => (
                  <label
                    key={persona}
                    className="flex items-center gap-2.5 p-2 rounded border border-slate-800 hover:bg-slate-800/50 cursor-pointer text-xs text-slate-200"
                  >
                    <input
                      type="radio"
                      name="assignee"
                      checked={selectedAssignee === persona}
                      onChange={() => setSelectedAssignee(persona)}
                      className="text-emerald-500 focus:ring-emerald-500"
                    />
                    <span>{persona}</span>
                  </label>
                )
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setIsAssignModalOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold rounded bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleAssign}
                className="px-3.5 py-1.5 text-xs font-semibold rounded bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                Save Assignment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Workspace Section Tabs Bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3" role="tablist" aria-label="Incident Workspace Sections">
        {[
          { key: 'all', label: 'All Sections' },
          { key: 'overview', label: 'Topology & AI' },
          { key: 'evidence', label: 'Evidence Explorer' },
          { key: 'remediation', label: 'Remediation & Guardrails' },
          { key: 'runbooks', label: 'Runbooks & Similarity' },
          { key: 'timeline', label: 'Timeline Journal' },
          { key: 'report', label: 'Post-Incident Report (Appendix K)' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            data-testid={`workspace-tab-${tab.key}`}
            onClick={() => setActiveTab(tab.key as any)}
            className={`rounded-lg px-3 py-1.5 text-xs font-mono font-medium transition-colors ${
              activeTab === tab.key
                ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Topology & Evidence Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Affected Components */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Affected Topology Components</h2>
          <ul className="mt-3 space-y-2">
            {currentIncident.affectedComponents?.map((comp, idx) => (
              <li key={idx} className="flex items-center justify-between font-mono text-xs text-slate-300">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  {comp}
                </span>
                <span className="text-slate-400">Target</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Evidence Logs & Artifacts */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Investigation Artifacts</h2>
          <div className="mt-3 space-y-2">
            {currentIncident.evidenceIds?.map((eid, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded border border-slate-800 bg-slate-950 p-2 text-xs"
              >
                <span className="font-mono text-slate-300">{eid}</span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">Correlated</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Autonomous AI Investigation & Hypotheses Workspace */}
      <section data-testid="ai-investigation-section" className="space-y-4">
        <InvestigationLauncher
          incidentId={currentIncident.id}
          incidentNumber={currentIncident.incidentNumber}
          serviceName={currentIncident.serviceName || 'checkout-service'}
          userRole={userRole}
          isAnalyzing={isAnalyzing}
          onLaunch={handleLaunchInvestigation}
        />

        {investigationReport && (
          <InvestigationResultsView
            report={investigationReport}
            userRole={userRole}
            isAnalyzing={isAnalyzing}
            onRerun={handleLaunchInvestigation}
          />
        )}

        <ProviderStatusBanner providers={providers} />
      </section>

      {/* Multi-Signal Evidence Explorer */}
      <EvidenceExplorer
        evidencePackage={evidencePackage}
        userRole={userRole}
        isLoading={loadingEvidence}
        onRefreshPreview={handleRefreshEvidencePreview}
        onLookupSource={handleLookupSource}
      />

      {/* Historical Similar Incidents Panel (Feature 11) */}
      <SimilarIncidentsPanel similarIncidents={similarIncidents} />

      {/* Safe Remediation Review Panel (Feature 8, Appendix B.2, C, ADR-006) */}
      <section data-testid="remediation-proposals-section" className="space-y-4">
        {proposals.map((prop) => (
          <RemediationReviewPanel
            key={prop.id}
            proposal={prop}
            userRole={userRole}
            verification={verifications[prop.id] || FALLBACK_VERIFICATION_RESULTS[prop.id] || null}
            onApprove={handleApproveProposal}
            onReject={handleRejectProposal}
            onExecute={handleExecuteProposal}
          />
        ))}
      </section>

      {/* Incident Timeline Journal & Responder Commentary Section */}
      <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-100">Timeline & Activity Journal</h2>
          <span className="text-xs text-slate-400 font-mono">{timelineEvents.length} chronological events</span>
        </div>

        {/* Comment Submission Form */}
        <form onSubmit={handleAddComment} className="space-y-2.5">
          <label htmlFor="comment-field" className="text-xs font-semibold uppercase text-slate-400 block font-mono">
            Add Responder Note / Commentary
          </label>
          <div className="flex gap-2">
            <input
              id="comment-field"
              type="text"
              placeholder={isViewer ? 'Viewer role is read-only...' : 'Type investigation note or action update...'}
              value={commentInput}
              disabled={isViewer || submittingComment}
              onChange={(e) => setCommentInput(e.target.value)}
              className="flex-1 rounded border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:border-emerald-500 focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isViewer || !commentInput.trim() || submittingComment}
              className="px-4 py-2 text-xs font-semibold rounded bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Post Note
            </button>
          </div>
        </form>

        {/* Events Feed */}
        <div className="space-y-3 pt-2">
          {timelineEvents.map((evt) => (
            <TimelineEventCard key={evt.id} evt={evt} />
          ))}
        </div>
      </div>

      {/* Post-Incident Report Section (Appendix K) */}
      {(activeTab === 'all' || activeTab === 'report') && (
        <section data-testid="incident-report-section" className="space-y-4">
          <ReportViewerCard
            report={reportData}
            reportRecord={reportRecord}
            userRole={userRole}
            onEditClick={() => setIsReportEditorOpen(true)}
            onRefreshClick={handleRefreshReport}
            onDownloadEvidence={handleDownloadEvidencePackage}
            isRefreshing={isRefreshingReport}
          />
        </section>
      )}

      {/* Report Editor Modal */}
      {reportRecord && (
        <ReportEditorModal
          reportRecord={reportRecord}
          userRole={userRole}
          isOpen={isReportEditorOpen}
          onClose={() => setIsReportEditorOpen(false)}
          onSave={handleSaveReportNarrative}
          onReloadLatest={() => {
            apiClient.getIncidentReport(currentIncident.id, 'json').then((res) => {
              if (res?.data) setReportData(res.data);
            });
            apiClient.listReports({ incidentId: currentIncident.id }).then((res) => {
              if (res?.data && res.data.length > 0) setReportRecord(res.data[0]);
            });
          }}
        />
      )}
    </div>
  );
}
