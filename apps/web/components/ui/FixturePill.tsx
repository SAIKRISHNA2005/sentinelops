/**
 * Truthful Synthetic Fixture Indicator Badge
 * Traceability: Spec §24, Appendix Q.3 Invariants
 * Authors: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';

export function FixturePill({ isFixture = true, label }: { isFixture?: boolean; label?: string }) {
  if (!isFixture) {
    return null;
  }

  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-medium border"
      style={{
        backgroundColor: 'var(--badge-fixture-bg)',
        color: 'var(--badge-fixture-text)',
        borderColor: 'var(--badge-fixture-border)',
      }}
      title="This record is a pre-seeded synthetic scenario fixture for portfolio demonstration"
    >
      [SYNTHETIC SCENARIO]
    </span>
  );
}
