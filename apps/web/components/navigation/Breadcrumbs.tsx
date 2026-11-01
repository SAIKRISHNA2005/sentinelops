'use client';

/**
 * SentinelOps Navigation Breadcrumbs
 * Traceability: Spec §10, WCAG 2.1 AA Compliance
 * Author: Shylesh Kumar (Frontend & Product Lead)
 */

import React from 'react';
import Link from 'next/link';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  active?: boolean;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumbs({ items, className = '' }: BreadcrumbsProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex items-center text-xs font-mono text-[var(--text-muted)] ${className}`}
    >
      <ol className="flex items-center flex-wrap gap-1.5">
        <li>
          <Link
            href="/"
            className="hover:text-[var(--text-primary)] transition-colors focus:outline-none focus:underline"
          >
            COMMAND CENTER
          </Link>
        </li>

        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={index} className="flex items-center gap-1.5">
              <span className="text-[var(--text-muted)]/60" aria-hidden="true">
                /
              </span>
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="hover:text-[var(--text-primary)] transition-colors focus:outline-none focus:underline"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  className="text-[var(--accent-primary)] font-semibold"
                  aria-current={isLast ? 'page' : undefined}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

