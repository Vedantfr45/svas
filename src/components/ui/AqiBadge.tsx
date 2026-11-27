'use client';

import React from 'react';
import { CpcbCategory, UsAqiCategory } from '@/types';
import { getCpcbAccent } from '@/lib/aqi';

interface AqiBadgeProps {
  label: string;
  category: CpcbCategory | UsAqiCategory;
  standard?: 'CPCB NAQI' | 'US AQI';
  size?: 'sm' | 'md' | 'lg';
}

export function AqiBadge({ label, category, standard, size = 'md' }: AqiBadgeProps) {
  const accent = getCpcbAccent(category as any);

  const sizeClasses =
    size === 'sm'
      ? 'px-2.5 py-1 text-xs'
      : size === 'lg'
      ? 'px-4 py-2 text-sm'
      : 'px-3 py-1.5 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full bg-surface shadow-neu-raised-sm ${sizeClasses} font-medium text-[var(--text-main)] transition-all`}
    >
      <span
        className="inline-block h-2 w-2 rounded-full animate-subtle-pulse shrink-0"
        style={{
          backgroundColor: accent.hex,
          boxShadow: `0 0 6px ${accent.glow}`,
        }}
      />
      {standard && <span className="text-[var(--text-sub)] text-[11px]">{standard}:</span>}
      <span className="font-semibold" style={{ color: accent.hex }}>
        {label || category}
      </span>
    </span>
  );
}
