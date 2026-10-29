'use client';

import { use, useState, useEffect, useMemo } from 'react';
import { ApiClient, ProblemDetailsClientError } from '../../../lib/api-client';
import type { IncidentDetail, UserRole } from '../../../lib/contracts';
import { SeverityBadge, StatusBadge } from '../../../components/ui/Badge';
import { FixturePill } from '../../../components/ui/FixturePill';
import { ActionGateButton } from '../../../components/remediation/ActionGateButton';
import { useAuth } from '../../../contexts/AuthContext';

// Pre-seeded detail fixture for offline or waking instances
const FALLBACK_DETAIL_FIXTURE: IncidentDetail = {
  id: '550e8400-e29b-41d4-a716-446655440001',
  incidentNumber: 'INC-0001',
  title: 'Redis Cache Exhaustion & Elevated P99 Latency',
  description: 'Sudden spike in eviction rate on redis-master. Latency on /api/v1/checkout exceeded 1200ms.',
  severity: 'critical',
  status: 'mitigating',
  environment: 'production',
  serviceId: 'srv-checkout',
  serviceName: 'checkout-service',
  summary: 'Sudden spike in eviction rate on redis-master. Latency on /api/v1/checkout exceeded 1200ms.',
  rootCauseHypothesis: 'Misconfigured maxmemory-policy combined with batch catalog reindex burst.',
  affectedComponents: ['redis-master', 'checkout-service', 'cart-cache'],
  evidenceIds: ['ev-01', 'ev-02'],
  version: 1,
  isFixture: true,
  createdAt: '2026-10-28T14:00:00Z',
  updatedAt: '2026-10-28T14:12:00Z',
  detectedAt: '2026-10-28T14:00:00Z',
};

interface IncidentPageProps {
  params: Promise<{ id: string }>;
}

export default function IncidentDetailPage({ params }: IncidentPageProps) {
  const resolvedParams = use(params);
  const incidentId = resolvedParams.id;

  const [incident, setIncident] = useState<IncidentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);
  const { role: userRole, switchRole } = useAuth();
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const apiClient = useMemo(() => new ApiClient('', userRole), [userRole]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);
    setIsConflict(false);

    apiClient
      .getIncident(incidentId)
      .then((data) => {
        if (isMounted) {
          setIncident(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        if (err instanceof ProblemDetailsClientError) {
          if (err.isConflict) {
            setIsConflict(true);
            setError(`Conflict: Version collision (HTTP 409). Another responder updated this incident.`);
          } else {
            setError(`API Error [${err.status}]: ${err.detail || err.message}`);
          }
        } else {
          // If offline/cold-start, use fallback fixture
          console.warn('API unreachable, mounting resilient detail fixture.');
          setIncident(FALLBACK_DETAIL_FIXTURE);
        }
        setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [apiClient, incidentId]);

  const handleSimulateRemediation = async () => {
    if (!incident) return;
    setActionSuccess(null);
    setError(null);
    setIsConflict(false);

    try {
      // Simulate optimistic update payload
      const updated = await apiClient.patchIncident(incident.id, {
        status: 'mitigating',
        version: incident.version, // send current version
      });
      setIncident(updated);
      setActionSuccess('Remediation action simulated successfully. Status advanced to mitigating.');
    } catch (err: unknown) {
      if (err instanceof ProblemDetailsClientError) {
        if (err.isConflict) {
          setIsConflict(true);
          setError(
            'Version conflict: Incident has been modified by another actor. Please reload latest state before proceeding.'
          );
        } else {
          setError(`Remediation rejected [HTTP ${err.status}]: ${err.detail}`);
        }
      } else {
        setError('Unexpected error communicating with remediation service.');
      }
    }
  };

  const handleReloadLatest = () => {
    setLoading(true);
    setError(null);
    setIsConflict(false);
    apiClient
      .getIncident(incidentId)
      .then((data) => {
        setIncident(data);
        setLoading(false);
      })
      .catch(() => {
        // Fallback version increment simulation
        if (incident) {
          setIncident({ ...incident, version: incident.version + 1 });
        }
        setLoading(false);
      });
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex items-center gap-3 text-slate-400">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          <span>Loading incident triage console...</span>
        </div>
      </div>
    );
  }

  if (!incident && error && !isConflict) {
    return (
      <div className="rounded-lg border border-red-500/30 bg-red-950/20 p-6 text-red-200">
        <h2 className="text-lg font-semibold">Incident Retrieval Failed</h2>
        <p className="mt-2 text-sm">{error}</p>
      </div>
    );
  }

  const currentIncident = incident || FALLBACK_DETAIL_FIXTURE;

  return (
    <div className="space-y-6">
      {/* Role Switcher Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-800 bg-slate-900/60 p-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Active Role Profile:</span>
          <select
            value={userRole}
            onChange={(e) => switchRole(e.target.value as UserRole)}
            className="rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="viewer">Viewer (Read-Only Demo)</option>
            <option value="operator">Operator (Incident Responder)</option>
            <option value="admin">Admin (Site Reliability Lead)</option>
          </select>
        </div>

        {currentIncident.isFixture && <FixturePill label="SYNTHETIC SCENARIO" />}
      </div>

      {/* Conflict Recovery Alert Banner */}
      {isConflict && (
        <div
          role="alert"
          className="rounded-lg border border-amber-500/40 bg-amber-950/30 p-4 text-amber-200 shadow-lg"
        >
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-amber-100">409 Conflict: Concurrent Modification Detected</h3>
              <p className="mt-1 text-sm text-amber-300/90">{error}</p>
            </div>
            <button
              onClick={handleReloadLatest}
              className="rounded bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              Reload Latest State
            </button>
          </div>
        </div>
      )}

      {/* Success Notification */}
      {actionSuccess && (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-4 text-sm font-medium text-emerald-200"
        >
          {actionSuccess}
        </div>
      )}

      {/* Incident Header Card */}
      <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <span className="font-mono text-sm font-bold text-emerald-400">{currentIncident.incidentNumber}</span>
              <SeverityBadge severity={currentIncident.severity} />
              <StatusBadge status={currentIncident.status} />
              <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-400">
                v{currentIncident.version} (optimistic lock)
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-100">{currentIncident.title}</h1>
          </div>

          {/* Action Gate Button with Role Enforcing */}
          <ActionGateButton
            userRole={userRole}
            label="Simulate Remediation Action"
            onClick={handleSimulateRemediation}
            disabled={isConflict || currentIncident.status === 'mitigating'}
          />
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          {currentIncident.summary || currentIncident.description}
        </p>

        {currentIncident.rootCauseHypothesis && (
          <div className="mt-4 rounded border border-slate-800 bg-slate-950/80 p-3">
            <span className="text-xs font-semibold uppercase text-slate-400">Root Cause Hypothesis:</span>
            <p className="mt-1 text-xs text-slate-300">{currentIncident.rootCauseHypothesis}</p>
          </div>
        )}
      </div>

      {/* Component & Evidence Grid */}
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
    </div>
  );
}
