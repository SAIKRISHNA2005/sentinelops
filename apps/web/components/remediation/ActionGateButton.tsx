'use client';

/**
 * Role-Based Action Gate Button
 * Traceability: Spec §24.2, §25.3, Appendix A (RBAC Matrix)
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';
import type { UserRole } from '../../lib/contracts';
import { useAuth } from '../../contexts/AuthContext';

export interface ActionGateButtonProps {
  role?: UserRole;
  userRole?: UserRole;
  label?: string;
  actionLabel?: string;
  children?: React.ReactNode;
  onClick?: () => void;
  onExecute?: () => void;
  className?: string;
  allowedRoles?: UserRole[];
  disabled?: boolean;
}

export function ActionGateButton({
  role,
  userRole,
  label,
  actionLabel,
  children,
  onClick,
  onExecute,
  className = '',
  allowedRoles = ['operator', 'lead', 'admin', 'responder'],
  disabled = false,
}: ActionGateButtonProps) {
  const auth = useAuth();
  // If role is explicitly provided, use it; otherwise fall back to active session role
  const activeRole: UserRole = userRole || role || auth.role || 'viewer';
  const isViewer = role === 'viewer' || activeRole === 'viewer';
  const isAllowed = !isViewer && allowedRoles.includes(activeRole) && !disabled;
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
          {disabled
            ? 'Action is currently unavailable or undergoing mitigation'
            : 'Public Viewer access is read-only by contract (Spec §24.2). Remediation simulation restricted to Operator / SRE Lead roles in hosted demo mode.'}
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={clickHandler}
      className={`px-3 py-1.5 text-xs font-semibold rounded bg-[var(--color-accent)] text-[var(--surface-base)] hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer ${className}`}
    >
      {buttonContent}
    </button>
  );
}
