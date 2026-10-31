'use client';

/**
 * Background Job Cancellation Confirmation Modal Component
 * Traceability: Spec Section 7, Section 13, Section 28, WCAG 2.1 AA
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState, useEffect } from 'react';
import type { UserRole } from '../../lib/contracts.ts';

export interface JobCancelModalProps {
  isOpen: boolean;
  jobId: string;
  userRole: UserRole;
  isCancelling?: boolean;
  onConfirm: (reason: string) => Promise<void>;
  onClose: () => void;
}

export function JobCancelModal({
  isOpen,
  jobId,
  userRole,
  isCancelling = false,
  onConfirm,
  onClose,
}: JobCancelModalProps) {
  const [reason, setReason] = useState('Manual operator intervention');
  const isViewer = userRole === 'viewer';

  // Handle ESC key to dismiss modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isCancelling) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isCancelling, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer || isCancelling) return;
    await onConfirm(reason.trim() || 'Manual operator cancellation');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-surface)] p-6 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <h2 id="cancel-dialog-title" className="text-base font-bold text-[var(--text-primary)]">
              Cancel Background Job
            </h2>
            <p className="text-xs text-[var(--text-muted)] font-mono">Job: {jobId}</p>
          </div>
          <button
            onClick={onClose}
            disabled={isCancelling}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-sm font-mono focus:outline-none"
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Cancelling this job will release any active worker lease and permanently transition its status to{' '}
          <strong className="text-slate-300">cancelled</strong>. This action is auditable in the event timeline.
        </p>

        {isViewer ? (
          <div
            role="alert"
            className="rounded border border-amber-800/40 bg-amber-950/20 p-3 text-xs text-amber-300"
          >
            <p className="font-semibold mb-1">Viewer Mode: Cancellation Disabled</p>
            <p className="text-[11px] text-amber-400/90">
              The public demo Viewer role is restricted to read-only access. Switch to Responder or Admin role in the
              navigation bar to execute cancellation actions.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="cancel-reason-input" className="text-xs font-semibold text-[var(--text-secondary)] block">
                Cancellation Reason *
              </label>
              <textarea
                id="cancel-reason-input"
                rows={2}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Enter justification for cancelling this run..."
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--surface-sunken)] p-2.5 text-xs text-[var(--text-primary)] focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={onClose}
                disabled={isCancelling}
                className="px-3.5 py-1.5 text-xs font-medium rounded border border-[var(--border-subtle)] bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:bg-[var(--surface-surface)]"
              >
                Keep Running
              </button>
              <button
                type="submit"
                data-testid="confirm-cancel-button"
                disabled={isCancelling || !reason.trim()}
                className="px-4 py-1.5 text-xs font-bold rounded bg-rose-600 hover:bg-rose-500 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                {isCancelling ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </form>
        )}

        {isViewer && (
          <div className="flex justify-end pt-2 border-t border-[var(--border-subtle)]">
            <button
              onClick={onClose}
              className="px-4 py-1.5 text-xs font-semibold rounded bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:bg-[var(--surface-surface)]"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

