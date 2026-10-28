'use client';

/**
 * Role-Based Action Gate Button
 * Traceability: Spec §24.2, §25.3
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';
import type { UserRole } from '../../lib/contracts.ts';

export interface ActionGateButtonProps {
  role: UserRole;
  label?: string;
  actionLabel?: string;
  children?: React.ReactNode;
  onClick?: () => void;
  onExecute?: () => void;
  className?: string;
  allowedRoles?: UserRole[];
}

export function ActionGateButton({
  role,
  label,
  actionLabel,
  children,
  onClick,
  onExecute,
  className = '',
  allowedRoles = ['operator', 'lead', 'admin'],
}: ActionGateButtonProps) {
  const isViewer = role === 'viewer';
  const isAllowed = !isViewer && allowedRoles.includes(role);
  const clickHandler = onExecute || onClick;
  const buttonContent = children || label || actionLabel || 'Execute Action';

  if (!isAllowed || isViewer) {
    return (
      <div className="relative inline-block group">
        <button
          type="button"
          disabled={isViewer || !isAllowed}
          className={`px-3 py-1.5 text-xs font-semibold rounded bg-[var(--surface-raised)] text-[var(--text-muted)] cursor-not-allowed border border-[var(--border-subtle)] opacity-60 ${className}`}
        >
          {buttonContent}
        </button>
        <div
          role="tooltip"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block w-56 px-2.5 py-1.5 text-[11px] font-sans text-center text-[var(--text-primary)] bg-[var(--surface-raised)] border border-[var(--border-strong)] rounded shadow-xl z-50 pointer-events-none"
        >
          Remediation actions require Operator or Lead role. Public Viewer access is read-only by contract.
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={clickHandler}
      className={`px-3 py-1.5 text-xs font-semibold rounded bg-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/90 text-[var(--surface-base)] transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--accent-primary)] ${className}`}
    >
      {buttonContent}
    </button>
  );
}
