'use client';

/**
 * Remediation Review & Approval Panel Component
 * Traceability: Spec Feature 8, Appendix B.2, Appendix C, ADR-006
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState, useEffect, useMemo } from 'react';
import type {
  RemediationProposal,
  RemediationProposalStatus,
  UserRole,
  VerificationResult,
} from '../../lib/contracts';
import { VerificationResultsCard } from './VerificationResultsCard';

export interface RemediationReviewPanelProps {
  proposal: RemediationProposal;
  userRole?: UserRole;
  verification?: VerificationResult | null;
  onApprove?: (proposalId: string, reason: string) => Promise<void>;
  onReject?: (proposalId: string, reason: string) => Promise<void>;
  onExecute?: (proposalId: string) => Promise<void>;
  className?: string;
}

export function RemediationReviewPanel({
  proposal,
  userRole = 'viewer',
  verification = null,
  onApprove,
  onReject,
  onExecute,
  className = '',
}: RemediationReviewPanelProps) {
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [confirmCheckbox, setConfirmCheckbox] = useState(false);
  const [approvalReason, setApprovalReason] = useState('');
  const [isApprovingModalOpen, setIsApprovingModalOpen] = useState(false);
  const [isRejectingModalOpen, setIsRejectingModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Time remaining countdown computation
  const [timeRemaining, setTimeRemaining] = useState<string>('');

  useEffect(() => {
    const updateCountdown = () => {
      const now = Date.now();
      const expiry = new Date(proposal.expiresAt).getTime();
      const diffMs = expiry - now;

      if (diffMs <= 0) {
        setTimeRemaining('EXPIRED');
        return;
      }

      const totalSeconds = Math.floor(diffMs / 1000);
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      setTimeRemaining(`${minutes}m ${seconds.toString().padStart(2, '0')}s`);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [proposal.expiresAt]);

  const isViewer = userRole === 'viewer';
  const canApprove = !isViewer && proposal.status === 'pending_approval';
  const canExecute = !isViewer && proposal.status === 'approved';

  const getStatusBadge = (status: RemediationProposalStatus) => {
    switch (status) {
      case 'proposed':
        return 'bg-blue-500/15 text-blue-300 border-blue-500/40';
      case 'pending_approval':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/40 animate-pulse';
      case 'approved':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
      case 'executing':
        return 'bg-purple-500/15 text-purple-300 border-purple-500/40 animate-pulse';
      case 'simulated':
      case 'succeeded':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50';
      case 'failed':
      case 'rejected':
      case 'cancelled':
      case 'expired':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/40';
      default:
        return 'bg-slate-700 text-slate-300 border-slate-600';
    }
  };

  const getRiskBadge = (risk: string) => {
    switch (risk) {
      case 'critical':
      case 'high':
        return 'bg-rose-900/60 text-rose-300 border-rose-600/50';
      case 'medium':
        return 'bg-amber-900/60 text-amber-300 border-amber-600/50';
      case 'low':
      default:
        return 'bg-blue-900/60 text-blue-300 border-blue-600/50';
    }
  };

  const handleApproveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onApprove) return;
    setIsSubmitting(true);
    setActionError(null);
    try {
      await onApprove(proposal.id, approvalReason || 'Approved for simulated remediation execution');
      setIsApprovingModalOpen(false);
      setApprovalReason('');
    } catch (err: any) {
      setActionError(err.message || 'Failed to approve proposal');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onReject) return;
    setIsSubmitting(true);
    setActionError(null);
    try {
      await onReject(proposal.id, rejectReason || 'Rejected by operator');
      setIsRejectingModalOpen(false);
      setRejectReason('');
    } catch (err: any) {
      setActionError(err.message || 'Failed to reject proposal');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExecuteConfirmed = async () => {
    if (!onExecute || !confirmCheckbox) return;
    setIsSubmitting(true);
    setActionError(null);
    try {
      await onExecute(proposal.id);
      setIsConfirmModalOpen(false);
      setConfirmCheckbox(false);
    } catch (err: any) {
      setActionError(err.message || 'Failed to execute simulated remediation');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      data-testid="remediation-review-panel"
      className={`rounded-lg border-2 border-amber-500/40 bg-[var(--surface-surface)]/95 p-6 space-y-6 shadow-2xl relative ${className}`}
    >
      {/* Top Simulation Mode Callout */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex items-center gap-2.5">
          <span className="h-3 w-3 rounded-full bg-amber-400 animate-ping" aria-hidden="true" />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-mono font-bold tracking-wider text-[var(--text-primary)]">
                SAFE REMEDIATION PROPOSAL REVIEW (FEATURE 8)
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                SIMULATION MODE — ZERO CLOUD MUTATION
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] font-mono">
              Proposal ID: {proposal.id} • Version: v{proposal.version} (optimistic lock bound)
            </p>
          </div>
        </div>

        {/* Status & Expiry Badge */}
        <div className="flex items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded text-xs font-mono font-bold uppercase tracking-wider border ${getStatusBadge(
              proposal.status
            )}`}
            data-testid="proposal-status-badge"
          >
            {proposal.status}
          </span>
          <span
            className={`px-2 py-1 rounded text-xs font-mono font-semibold border ${
              timeRemaining === 'EXPIRED'
                ? 'bg-rose-950 text-rose-300 border-rose-800'
                : 'bg-slate-900 text-slate-300 border-slate-700'
            }`}
            data-testid="countdown-timer"
            title="Time until this proposal expires"
          >
            ⏱ {timeRemaining}
          </span>
        </div>
      </div>

      {/* Public Viewer Security Callout Banner */}
      {isViewer && (
        <div
          role="note"
          className="rounded border border-amber-600/40 bg-amber-950/20 p-3 text-xs text-amber-200 flex items-start gap-2.5"
          data-testid="viewer-restriction-banner"
        >
          <span className="text-amber-400 font-bold shrink-0">⚠</span>
          <p className="leading-relaxed">
            <strong>Public Viewer Boundary (Spec §24.2):</strong> You are currently observing in read-only Viewer mode. Approvals and execution triggers are disabled. Switch to <em>Responder</em> or <em>Admin</em> role in the top header to simulate remediation actions.
          </p>
        </div>
      )}

      {/* Action Metadata Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4 space-y-2">
          <span className="text-[10px] font-mono font-bold uppercase text-[var(--text-muted)] block">
            Allowlisted Action Type
          </span>
          <div className="flex items-center gap-2">
            <code className="text-xs font-mono font-bold text-cyan-300 bg-slate-900 px-2 py-1 rounded border border-slate-700">
              {proposal.actionType}
            </code>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${getRiskBadge(proposal.risk)}`}>
              {proposal.risk} risk
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] font-sans pt-1">
            Target Service: <span className="text-[var(--text-primary)] font-mono font-semibold">{proposal.target}</span> ({proposal.targetEnvironment})
          </p>
        </div>

        <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4 space-y-2">
          <span className="text-[10px] font-mono font-bold uppercase text-[var(--text-muted)] block">
            Cryptographic Integrity Binding
          </span>
          <p className="text-[11px] font-mono text-[var(--text-muted)] truncate" title={proposal.paramsHash}>
            Params SHA-256: <code className="text-slate-300">{proposal.paramsHash.slice(0, 20)}...</code>
          </p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Correlated Evidence Citations:{' '}
            <span className="font-mono text-slate-300">
              {proposal.evidenceIds && proposal.evidenceIds.length > 0 ? proposal.evidenceIds.join(', ') : 'None'}
            </span>
          </p>
        </div>
      </div>

      {/* Rationale & Expected Outcome */}
      <div className="space-y-3">
        <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4 space-y-1.5">
          <span className="text-[10px] font-mono font-bold uppercase text-slate-400 block">
            Engineering Rationale & Justification
          </span>
          <p className="text-xs text-slate-200 leading-relaxed font-sans">{proposal.rationale}</p>
        </div>

        <div className="rounded border border-emerald-900/40 bg-emerald-950/20 p-4 space-y-1.5">
          <span className="text-[10px] font-mono font-bold uppercase text-emerald-400 block">
            Expected Post-Action Recovery Result
          </span>
          <p className="text-xs text-emerald-200 leading-relaxed font-sans">{proposal.expectedOutcome}</p>
        </div>
      </div>

      {/* Preconditions Checklist & Rollback Plan */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Preconditions */}
        <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4 space-y-2.5">
          <span className="text-[11px] font-mono font-bold uppercase text-[var(--text-muted)] block">
            Safety Preconditions Checklist
          </span>
          <ul className="space-y-1.5 text-xs font-sans">
            {proposal.preconditions.map((item, idx) => (
              <li key={idx} className="flex items-center justify-between text-slate-300">
                <span className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${item.passed ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                  {item.check}
                </span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    item.passed ? 'text-emerald-400 bg-emerald-950/50' : 'text-rose-400 bg-rose-950/50'
                  }`}
                >
                  {item.passed ? 'PASSED' : 'FAILED'}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Rollback Plan */}
        <div className="rounded border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold uppercase text-[var(--text-muted)] block">
              Automated Rollback Protocol
            </span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
              Risk: {proposal.rollbackPlan.risk}
            </span>
          </div>
          <p className="text-xs font-semibold text-slate-200">{proposal.rollbackPlan.action}</p>
          <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-400 font-sans">
            {proposal.rollbackPlan.steps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </div>
      </div>

      {/* Action Trigger Controls */}
      <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-[var(--text-muted)] font-mono">
          {proposal.status === 'pending_approval' && 'Action requires explicit two-person human approval.'}
          {proposal.status === 'approved' && 'Action approved. Ready for execution in simulated environment.'}
          {proposal.status === 'executing' && 'Executing remediation in simulated sandbox...'}
          {proposal.status === 'simulated' && 'Remediation completed in simulated sandbox. Review telemetry verification.'}
        </div>

        <div className="flex items-center gap-3">
          {/* Approve / Reject Controls */}
          {proposal.status === 'pending_approval' && (
            <>
              <button
                type="button"
                disabled={isViewer || isSubmitting}
                onClick={() => setIsRejectingModalOpen(true)}
                className="px-3.5 py-1.5 text-xs font-semibold rounded bg-slate-800 text-rose-300 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                data-testid="reject-action-btn"
              >
                Reject Action
              </button>

              <button
                type="button"
                disabled={isViewer || isSubmitting}
                onClick={() => setIsApprovingModalOpen(true)}
                className="px-4 py-1.5 text-xs font-semibold rounded bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-lg"
                data-testid="approve-action-btn"
              >
                Approve Action
              </button>
            </>
          )}

          {/* Execute Control */}
          {proposal.status === 'approved' && (
            <button
              type="button"
              disabled={isViewer || isSubmitting}
              onClick={() => setIsConfirmModalOpen(true)}
              className="px-4 py-1.5 text-xs font-bold rounded bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-lg animate-bounce"
              data-testid="execute-action-btn"
            >
              Execute Simulated Remediation
            </button>
          )}

          {/* Executing Spinner */}
          {proposal.status === 'executing' && (
            <div className="flex items-center gap-2 text-xs font-mono text-purple-300">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-purple-400 border-t-transparent" />
              <span>Simulating Remediation...</span>
            </div>
          )}
        </div>
      </div>

      {actionError && (
        <div role="alert" className="rounded bg-rose-950/40 border border-rose-600/50 p-2.5 text-xs text-rose-200">
          {actionError}
        </div>
      )}

      {/* Embedded Verification Results if simulated or succeeded */}
      {(proposal.status === 'simulated' || proposal.status === 'succeeded') && verification && (
        <div className="pt-4 border-t border-[var(--border-subtle)]">
          <VerificationResultsCard verification={verification} />
        </div>
      )}

      {/* Two-Step Execution Confirmation Modal */}
      {isConfirmModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-lg border border-amber-500/60 bg-slate-900 p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-amber-200 font-mono">
              Confirm Simulated Remediation Execution
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              You are about to execute action <strong>{proposal.actionType}</strong> against target{' '}
              <strong>{proposal.target}</strong>.
            </p>

            <div className="rounded bg-slate-950 p-3 border border-slate-800 text-xs font-mono space-y-1 text-slate-300">
              <p>Action: {proposal.actionType}</p>
              <p>Execution Mode: simulate (server locked)</p>
              <p>Version Lock: v{proposal.version}</p>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={confirmCheckbox}
                onChange={(e) => setConfirmCheckbox(e.target.checked)}
                className="mt-0.5 rounded text-amber-500 focus:ring-amber-500"
                data-testid="confirm-simulation-checkbox"
              />
              <span>
                I confirm this action will be executed in <strong>simulation mode</strong> with zero live cloud infrastructure writes.
              </span>
            </label>

            <div className="flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => {
                  setIsConfirmModalOpen(false);
                  setConfirmCheckbox(false);
                }}
                className="px-3.5 py-1.5 text-xs font-semibold rounded bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!confirmCheckbox || isSubmitting}
                onClick={handleExecuteConfirmed}
                className="px-4 py-1.5 text-xs font-bold rounded bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                data-testid="confirm-execute-btn"
              >
                {isSubmitting ? 'Simulating...' : 'Confirm & Execute'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approval Reason Modal */}
      {isApprovingModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleApproveSubmit}
            className="w-full max-w-md rounded-lg border border-emerald-500/60 bg-slate-900 p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-bold text-emerald-200 font-mono">
              Approve Remediation Proposal
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              Provide an operational rationale for signing off on this proposal. Approval is cryptographically bound to version v{proposal.version}.
            </p>

            <textarea
              required
              rows={3}
              placeholder="e.g. Preconditions verified on canary replica; traffic drain verified."
              value={approvalReason}
              onChange={(e) => setApprovalReason(e.target.value)}
              className="w-full rounded border border-slate-700 bg-slate-950 p-2.5 text-xs text-slate-200 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
              data-testid="approval-reason-input"
            />

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsApprovingModalOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold rounded bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!approvalReason.trim() || isSubmitting}
                className="px-4 py-1.5 text-xs font-semibold rounded bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-40 transition-colors"
                data-testid="submit-approval-btn"
              >
                {isSubmitting ? 'Submitting...' : 'Sign & Approve'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reject Reason Modal */}
      {isRejectingModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleRejectSubmit}
            className="w-full max-w-md rounded-lg border border-rose-500/60 bg-slate-900 p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-bold text-rose-200 font-mono">
              Reject Remediation Proposal
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">
              Provide the reason for rejecting this proposed action. The proposal will transition to terminal <code>rejected</code> state.
            </p>

            <textarea
              required
              rows={3}
              placeholder="e.g. Action risk unacceptable during business hours; alternate mitigation preferred."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full rounded border border-slate-700 bg-slate-950 p-2.5 text-xs text-slate-200 placeholder-slate-500 focus:border-rose-500 focus:outline-none"
              data-testid="reject-reason-input"
            />

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsRejectingModalOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold rounded bg-slate-800 text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!rejectReason.trim() || isSubmitting}
                className="px-4 py-1.5 text-xs font-semibold rounded bg-rose-600 hover:bg-rose-500 text-white disabled:opacity-40 transition-colors"
                data-testid="submit-rejection-btn"
              >
                {isSubmitting ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

