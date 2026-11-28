'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { UserProfile, SimulationScenario } from '@/types';
import { simulateWhatIfComparison } from '@/lib/impact';

interface TodayWhatIfCardProps {
  profile: UserProfile | null;
  ambientPm25: number;
}

/**
 * Compact What-If habit toggle card on the Today screen showing live
 * personal PM2.5 intake and household CO2 deltas.
 */
export function TodayWhatIfCard({
  profile,
  ambientPm25,
}: TodayWhatIfCardProps): React.ReactElement {
  const [useMetro, setUseMetro] = useState(profile?.commute.mode === 'metro_train');
  const [useN95, setUseN95] = useState(false);
  const [useBoxFan, setUseBoxFan] = useState(profile?.ownsAirPurifier ?? false);
  const [useInduction, setUseInduction] = useState(
    profile?.cookingFuel === 'induction_electric'
  );

  useEffect(() => {
    setUseMetro(profile?.commute.mode === 'metro_train');
    setUseN95(false);
    setUseBoxFan(profile?.ownsAirPurifier ?? false);
    setUseInduction(profile?.cookingFuel === 'induction_electric');
  }, [profile?.commute.mode, profile?.ownsAirPurifier, profile?.cookingFuel]);

  const comparison = useMemo(() => {
    const scenario: SimulationScenario = {
      commuteMode: useMetro ? 'metro_train' : profile?.commute.mode || 'two_wheeler',
      distanceKm: profile?.commute.distanceKm ?? 12,
      hasN95Commute: useN95,
      cookingFuel: useInduction ? 'induction_electric' : profile?.cookingFuel || 'lpg',
      hasDiyBoxFan: useBoxFan,
      hasWetMopping: false,
    };
    return simulateWhatIfComparison(profile, scenario, ambientPm25);
  }, [useMetro, useN95, useBoxFan, useInduction, profile, ambientPm25]);

  const pmRatioPct = Math.min(
    100,
    Math.max(
      6,
      Math.round(
        (comparison.simulated.dailyPm25IntakeUg /
          Math.max(comparison.baseline.dailyPm25IntakeUg, 1)) *
          100
      )
    )
  );
  const co2RatioPct = Math.min(
    100,
    Math.max(
      6,
      Math.round(
        (comparison.simulated.dailyCo2Kg / Math.max(comparison.baseline.dailyCo2Kg, 0.1)) * 100
      )
    )
  );

  const pills = [
    {
      label: 'Metro instead of current commute',
      active: useMetro,
      toggle: () => setUseMetro((v) => !v),
    },
    { label: 'N95 on commute', active: useN95, toggle: () => setUseN95((v) => !v) },
    { label: 'DIY box fan at night', active: useBoxFan, toggle: () => setUseBoxFan((v) => !v) },
    {
      label: 'Induction cooking',
      active: useInduction,
      toggle: () => setUseInduction((v) => !v),
    },
  ];

  return (
    <section
      aria-label="What if you changed one thing"
      className="lg:col-span-8 glass-card p-6 space-y-5"
    >
      <div className="space-y-1">
        <h2 className="text-xl font-normal text-white tracking-tight">
          What if you changed one thing?
        </h2>
        <p className="text-xs font-light text-zinc-400">
          Toggle a habit and see what it does to the air you breathe today.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {pills.map((pill) => (
          <button
            key={pill.label}
            type="button"
            onClick={pill.toggle}
            className={`rounded-full px-3.5 py-1.5 text-xs transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
              pill.active
                ? 'bg-white/[0.12] border-white/25 text-white font-normal'
                : 'bg-white/[0.03] border-white/[0.08] text-zinc-400 font-light hover:text-zinc-200'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-3">
          <span className="text-xs font-light text-zinc-400 block">PM2.5 you inhale today</span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-light text-white tabular-nums">
              {comparison.simulated.dailyPm25IntakeUg.toLocaleString()}
            </span>
            <span className="text-xs font-light text-zinc-400">µg / day</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-sky-400 transition-all duration-300"
              style={{ width: `${pmRatioPct}%` }}
            />
          </div>
          <span
            className={`text-[11px] font-light block ${
              comparison.percentPmReduction > 0 ? 'text-emerald-300' : 'text-zinc-400'
            }`}
          >
            {comparison.percentPmReduction > 0
              ? `${comparison.percentPmReduction}% less than your usual day`
              : 'No change'}
          </span>
        </div>

        <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-3">
          <span className="text-xs font-light text-zinc-400 block">
            CO₂ your household emits
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-light text-white tabular-nums">
              {comparison.simulated.dailyCo2Kg}
            </span>
            <span className="text-xs font-light text-zinc-400">kg / day</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-sky-400 transition-all duration-300"
              style={{ width: `${co2RatioPct}%` }}
            />
          </div>
          <span
            className={`text-[11px] font-light block ${
              comparison.percentCo2Reduction > 0 ? 'text-emerald-300' : 'text-zinc-400'
            }`}
          >
            {comparison.percentCo2Reduction > 0
              ? `${comparison.percentCo2Reduction}% less than your usual day`
              : 'No change'}
          </span>
        </div>
      </div>
    </section>
  );
}
