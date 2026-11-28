'use client';

import React from 'react';
import { CpcbCategory } from '@/types';
import { getCpcbAccent } from '@/lib/aqi';

export type ActiveTab = 'today' | 'simulator' | 'hacks' | 'ask' | 'impact';

interface NavigationProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  cpcbCategory?: CpcbCategory | null;
  className?: string;
  ariaLabel?: string;
}

/** Pill navigation bar for switching between primary SVAS screens. */
export function Navigation({
  activeTab,
  onChangeTab,
  cpcbCategory,
  className = '',
  ariaLabel = 'Main Navigation',
}: NavigationProps): React.ReactElement {
  const accent = getCpcbAccent(cpcbCategory);

  const tabs: { id: ActiveTab; label: string }[] = [
    { id: 'today', label: 'Today' },
    { id: 'simulator', label: 'What-If' },
    { id: 'hacks', label: 'Hacks & Swaps' },
    { id: 'ask', label: 'Ask SVAS' },
    { id: 'impact', label: 'My Impact' },
  ];

  return (
    <nav
      aria-label={ariaLabel}
      className={`inline-flex items-center glass-pill p-1 max-w-full overflow-x-auto no-scrollbar ${className}`}
    >
      <div className="flex items-center gap-0.5 sm:gap-1">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`relative flex items-center justify-center gap-2 rounded-full px-3.5 py-1.5 sm:px-4 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 shrink-0 whitespace-nowrap ${
                isActive
                  ? 'bg-white/[0.1] text-white font-normal border border-white/[0.12]'
                  : 'text-zinc-400 hover:text-zinc-200 font-light border border-transparent'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <span
                className="h-1.5 w-1.5 rounded-full shrink-0 transition-colors"
                style={
                  isActive
                    ? {
                        backgroundColor: accent.hex,
                        boxShadow: `0 0 6px ${accent.glow}`,
                      }
                    : { backgroundColor: 'rgba(161, 161, 170, 0.45)' }
                }
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
