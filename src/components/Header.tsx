'use client';

import React, { useState, useEffect } from 'react';
import { Compass, Wind } from 'lucide-react';
import { UserProfile, CurrentAirData } from '@/types';
import { getCpcbAccent } from '@/lib/aqi';
import { Navigation, ActiveTab } from './Navigation';

interface HeaderProps {
  profile: UserProfile | null;
  currentAir: CurrentAirData | null;
  onOpenProfile: () => void;
  onStartDemo: () => void;
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
}

export function Header({
  profile,
  currentAir,
  onOpenProfile,
  onStartDemo,
  activeTab,
  onChangeTab,
}: HeaderProps) {
  const [minutesAgo, setMinutesAgo] = useState(1);
  const accent = getCpcbAccent(currentAir?.cpcb_category);

  useEffect(() => {
    setMinutesAgo(1);
    const interval = setInterval(() => {
      setMinutesAgo((prev) => prev + 1);
    }, 60000);
    return () => clearInterval(interval);
  }, [currentAir?.pm2_5]);

  return (
    <header className="w-full border-b border-white/[0.07] bg-[#0c1a2c]/70 backdrop-blur-[18px] sticky top-0 z-40">
      <div className="fluid-container flex items-center justify-between py-3 gap-4">
        {/* Left: Round Logo + SVAS */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-full glass-surface">
            <Wind className="h-4 w-4 text-zinc-200" strokeWidth={1.25} />
          </div>
          <span className="text-lg font-normal tracking-tight text-white">SVAS</span>
        </div>

        {/* Centre: Nav Pill (Desktop) */}
        <div className="hidden lg:flex items-center justify-center">
          <Navigation
            activeTab={activeTab}
            onChangeTab={onChangeTab}
            cpcbCategory={currentAir?.cpcb_category}
          />
        </div>

        {/* Right: Demo guide + Live city status */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onStartDemo}
            className="flex items-center gap-1.5 rounded-full glass-surface hover:bg-white/[0.08] px-3.5 py-1.5 text-xs font-light text-zinc-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            aria-label="Start interactive demo guide"
          >
            <Compass className="h-3.5 w-3.5 text-zinc-300" strokeWidth={1.25} />
            <span className="hidden sm:inline">Demo guide</span>
          </button>

          <button
            type="button"
            onClick={onOpenProfile}
            className="flex items-center gap-2 rounded-full glass-surface hover:bg-white/[0.08] px-3.5 py-1.5 text-xs font-light text-zinc-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            aria-label={`Change city or household settings for ${profile?.city || 'Delhi'}`}
          >
            <span
              className="h-1.5 w-1.5 rounded-full animate-subtle-pulse shrink-0"
              style={{
                backgroundColor: accent.hex,
                boxShadow: `0 0 6px ${accent.glow}`,
              }}
            />
            <span className="font-normal text-white">{profile?.city || 'Delhi'} · Live</span>
            <span className="hidden xl:inline text-[11px] text-zinc-400">
              updated {minutesAgo <= 1 ? '1m' : `${minutesAgo}m`} ago
            </span>
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Nav Pill Row */}
      <div className="lg:hidden fluid-container pb-3 pt-1 flex justify-center overflow-x-auto no-scrollbar">
        <Navigation
          activeTab={activeTab}
          onChangeTab={onChangeTab}
          cpcbCategory={currentAir?.cpcb_category}
          ariaLabel="Mobile Navigation"
        />
      </div>
    </header>
  );
}
