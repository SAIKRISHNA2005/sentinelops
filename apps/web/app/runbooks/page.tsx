'use client';

/**
 * Standard Operating Procedures & Runbooks Page
 * Traceability: Spec Feature 7, Feature 11, Appendix J
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { ApiClient } from '../../lib/api-client';
import { FALLBACK_RUNBOOKS } from '../../lib/runbook-fixtures';
import { RunbooksConsole } from '../../components/runbooks/RunbooksConsole';
import { Breadcrumbs } from '../../components/navigation/Breadcrumbs';
import type { Runbook } from '../../lib/contracts';

export default function RunbooksPage() {
  const { role: userRole } = useAuth();
  const [runbooks, setRunbooks] = useState<Runbook[]>(FALLBACK_RUNBOOKS);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let mounted = true;
    const client = new ApiClient('', userRole);

    client
      .listRunbooks()
      .then((res) => {
        if (mounted && res && res.items && res.items.length > 0) {
          setRunbooks(res.items);
        }
      })
      .catch(() => {
        // Fall back gracefully to pre-seeded canonical runbooks
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [userRole]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex items-center gap-3 text-slate-400">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          <span>Loading standard operating runbooks...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'OPERATING RUNBOOKS', active: true }]} />
      <RunbooksConsole initialRunbooks={runbooks} userRole={userRole} />
    </div>
  );
}

