'use client';

/**
 * SentinelOps Runtime Execution Profile Badge (Profile H / L / E)
 * Traceability: Spec §4, §24, ADR-005
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';

export type ExecutionProfile = 'hosted_fixture' | 'docker_compose' | 'ec2_proof' | string;

interface ProfileBadgeProps {
  profile?: ExecutionProfile;
  className?: string;
}

export function ProfileBadge({
  profile = process.env.NEXT_PUBLIC_DEMO_EXECUTION_PROFILE || 'hosted_fixture',
  className = '',
}: ProfileBadgeProps) {
  const norm = String(profile).toLowerCase();

  let badgeStyle = 'bg-purple-950/80 text-purple-300 border-purple-700/70 shadow-[0_0_8px_rgba(168,85,247,0.2)]';
  let label = 'PROFILE H: HOSTED FIXTURE';
  let tooltip = 'Profile H: Hosted public demo on Vercel + Render with zero-cost ceiling and synthetic fixtures.';

  if (norm === 'docker_compose' || norm === 'profile_l' || norm === 'local') {
    badgeStyle = 'bg-emerald-950/80 text-emerald-300 border-emerald-600/70 shadow-[0_0_8px_rgba(16,185,129,0.2)]';
    label = 'PROFILE L: DOCKER COMPOSE';
    tooltip = 'Profile L: Full local product running Docker Compose with Prometheus, Loki, and worker process.';
  } else if (norm === 'ec2_proof' || norm === 'profile_e' || norm === 'ec2') {
    badgeStyle = 'bg-amber-950/80 text-amber-300 border-amber-600/70 shadow-[0_0_8px_rgba(245,158,11,0.2)]';
    label = 'PROFILE E: EC2 LIVE PROOF';
    tooltip = 'Profile E: Time-boxed live AWS EC2 proof verification with immediate teardown policy.';
  }

  return (
    <span
      data-testid="profile-badge"
      data-profile={norm}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-mono font-bold tracking-wider uppercase border ${badgeStyle} ${className}`}
      title={tooltip}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
      <span>{label}</span>
    </span>
  );
}

