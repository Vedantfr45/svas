'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { UserProfile, CommuteMode, CookingFuel, SimulationScenario } from '@/types';
import { simulateWhatIfComparison } from '@/lib/impact';
import {
  Car,
  Flame,
  Fan,
  ShieldCheck,
  Wind,
  RotateCcw,
  Sliders,
  TrendingDown,
  Cigarette,
  TreePine,
} from 'lucide-react';

interface SimulatorScreenProps {
  profile: UserProfile | null;
  currentPm25: number;
}

export function SimulatorScreen({ profile, currentPm25 }: SimulatorScreenProps) {
  const [scenario, setScenario] = useState<{
    commuteMode: CommuteMode;
    cookingFuel: CookingFuel;
    hasDiyBoxFan: boolean;
    wearsN95OnCommute: boolean;
    hasWetMopping: boolean;
  }>({
    commuteMode: profile?.commute.mode || 'two_wheeler',
    cookingFuel: profile?.cookingFuel || 'lpg',
    hasDiyBoxFan: profile?.ownsAirPurifier ?? false,
    wearsN95OnCommute: false,
    hasWetMopping: false,
  });

  useEffect(() => {
    setScenario({
      commuteMode: profile?.commute.mode || 'two_wheeler',
      cookingFuel: profile?.cookingFuel || 'lpg',
      hasDiyBoxFan: profile?.ownsAirPurifier ?? false,
      wearsN95OnCommute: false,
      hasWetMopping: false,
    });
  }, [profile?.commute.mode, profile?.cookingFuel, profile?.ownsAirPurifier]);

  const ambient = currentPm25 > 0 ? currentPm25 : 120;
  const distanceKm = profile?.commute.distanceKm || 12;

  const comparison = useMemo(() => {
    const scenarioObj: SimulationScenario = {
      commuteMode: scenario.commuteMode,
      distanceKm,
      hasN95Commute: scenario.wearsN95OnCommute,
      cookingFuel: scenario.cookingFuel,
      hasDiyBoxFan: scenario.hasDiyBoxFan,
      hasWetMopping: scenario.hasWetMopping,
    };

    return simulateWhatIfComparison(profile, scenarioObj, ambient);
  }, [scenario, profile, ambient, distanceKm]);

  const resetToProfile = () => {
    setScenario({
      commuteMode: profile?.commute.mode || 'two_wheeler',
      cookingFuel: profile?.cookingFuel || 'lpg',
      hasDiyBoxFan: profile?.ownsAirPurifier ?? false,
      wearsN95OnCommute: false,
      hasWetMopping: false,
    });
  };

  const commuteOptions: { id: CommuteMode; label: string }[] = [
    { id: 'metro_train', label: 'Metro (Train)' },
    { id: 'car_cab', label: 'Carpool / Cab' },
    { id: 'bus', label: 'Public Bus' },
    { id: 'two_wheeler', label: 'Two-Wheeler' },
    { id: 'walk_cycle', label: 'Walk / Cycle' },
    { id: 'wfh', label: 'Work From Home' },
  ];

  const fuelOptions: { id: CookingFuel; label: string }[] = [
    { id: 'induction_electric', label: 'Induction / Electric' },
    { id: 'lpg', label: 'LPG Gas' },
    { id: 'piped_gas', label: 'Piped Natural Gas' },
    { id: 'chulha_biomass_kerosene', label: 'Biomass / Wood / Coal' },
  ];

  return (
    <div id="demo-what-if" className="space-y-6 animate-fadeIn">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-light text-zinc-400">
            <Sliders className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />
            <span>Personal exposure modeling</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-normal text-white tracking-tight">
            &ldquo;What-If&rdquo; Smog Simulator
          </h1>
          <p className="text-xs sm:text-sm font-light text-zinc-400 max-w-2xl leading-relaxed">
            Toggle daily choices to simulate live changes in your personal inhaled PM2.5 intake (µg) and household CO₂ footprint (kg).
          </p>
        </div>

        <button
          onClick={resetToProfile}
          className="flex items-center gap-1.5 self-start sm:self-auto rounded-full bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2 text-xs font-light text-zinc-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <RotateCcw className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />
          <span>Reset to habits</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Interactive Simulation Controls */}
        <section
          aria-label="Simulation Controls"
          className="lg:col-span-5 min-[1440px]:col-span-4 space-y-6 glass-card p-6 sm:p-7"
        >
          <h2 className="text-xs font-light text-zinc-400 pb-3 border-b border-white/10">
            Simulated interventions
          </h2>

          {/* 1. Commute Mode */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-normal text-white flex items-center gap-2">
                <Car className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />
                Commute transit mode
              </label>
              <span className="text-[11px] font-light text-zinc-500">
                Baseline: {profile?.commute.mode.replace('_', ' ')}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {commuteOptions.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setScenario({ ...scenario, commuteMode: opt.id })}
                  className={`rounded-2xl py-2 px-3 text-xs text-center transition-colors border ${
                    scenario.commuteMode === opt.id
                      ? 'bg-white/15 border-white/25 text-white font-normal'
                      : 'bg-white/[0.03] border-white/10 text-zinc-400 font-light hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Cooking Fuel */}
          <div className="space-y-3 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between">
              <label className="text-xs font-normal text-white flex items-center gap-2">
                <Flame className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />
                Cooking fuel source
              </label>
              <span className="text-[11px] font-light text-zinc-500">
                Baseline: {profile?.cookingFuel}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {fuelOptions.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setScenario({ ...scenario, cookingFuel: opt.id })}
                  className={`rounded-2xl py-2 px-3 text-xs text-center transition-colors border ${
                    scenario.cookingFuel === opt.id
                      ? 'bg-white/15 border-white/25 text-white font-normal'
                      : 'bg-white/[0.03] border-white/10 text-zinc-400 font-light hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. N95 Respirator */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-xs font-normal text-white flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />
                Fitted N95 mask during transit
              </div>
              <p className="text-[11px] font-light text-zinc-400">
                Filters &ge;95% of fine combustion particles
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={scenario.wearsN95OnCommute}
              onClick={() => setScenario({ ...scenario, wearsN95OnCommute: !scenario.wearsN95OnCommute })}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border border-white/15 transition-colors p-0.5 ${
                scenario.wearsN95OnCommute ? 'bg-emerald-500/80' : 'bg-white/10'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4.5 w-4.5 h-[18px] w-[18px] transform rounded-full bg-white transition duration-200 ${
                  scenario.wearsN95OnCommute ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* 4. DIY Box Fan */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-xs font-normal text-white flex items-center gap-1.5">
                <Fan className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />
                DIY box fan + MERV-13 purifier
              </div>
              <p className="text-[11px] font-light text-zinc-400">
                Budget clean-air delivery (CADR &gt;250 m³/h)
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={scenario.hasDiyBoxFan}
              onClick={() => setScenario({ ...scenario, hasDiyBoxFan: !scenario.hasDiyBoxFan })}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border border-white/15 transition-colors p-0.5 ${
                scenario.hasDiyBoxFan ? 'bg-emerald-500/80' : 'bg-white/10'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-[18px] w-[18px] transform rounded-full bg-white transition duration-200 ${
                  scenario.hasDiyBoxFan ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* 5. Wet Mopping */}
          <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-xs font-normal text-white flex items-center gap-1.5">
                <Wind className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />
                Wet microfiber mopping (no dry sweeping)
              </div>
              <p className="text-[11px] font-light text-zinc-400">
                Captures settled dust without resuspending it
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={scenario.hasWetMopping}
              onClick={() => setScenario({ ...scenario, hasWetMopping: !scenario.hasWetMopping })}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border border-white/15 transition-colors p-0.5 ${
                scenario.hasWetMopping ? 'bg-emerald-500/80' : 'bg-white/10'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-[18px] w-[18px] transform rounded-full bg-white transition duration-200 ${
                  scenario.hasWetMopping ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Right Column: Live Before/After Visual Results */}
        <section
          aria-label="Simulation Results"
          className="lg:col-span-7 min-[1440px]:col-span-8 space-y-5 glass-card p-6 sm:p-7"
        >
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <h2 className="text-xs font-light text-zinc-400">
              Before &amp; after comparison
            </h2>
            <span className="text-xs font-light tabular-nums text-zinc-300">
              Ambient: {Math.round(ambient)} µg/m³
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Metric 1: Daily PM2.5 Intake */}
            <div className="space-y-3 rounded-[20px] glass-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-light text-zinc-400">
                Daily inhaled PM2.5 dose
              </span>
              {comparison.percentPmReduction > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-xs font-normal text-emerald-300">
                  <TrendingDown className="h-3 w-3" strokeWidth={1.25} />
                  -{comparison.percentPmReduction}% Intake
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-white/5 border border-white/10 px-2.5 py-0.5 text-xs font-light text-zinc-400">
                  No change
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <span className="text-[11px] font-light text-zinc-500 block">Current habits</span>
                <span className="text-3xl font-extralight tabular-nums text-zinc-300">
                  {comparison.baseline.dailyPm25IntakeUg.toLocaleString()}{' '}
                  <span className="text-xs font-light text-zinc-500">µg/day</span>
                </span>
              </div>

              <div>
                <span className="text-[11px] font-light text-emerald-300 block">What-If scenario</span>
                <span className="text-3xl font-extralight tabular-nums text-white">
                  {comparison.simulated.dailyPm25IntakeUg.toLocaleString()}{' '}
                  <span className="text-xs font-light text-zinc-400">µg/day</span>
                </span>
              </div>
            </div>

            <div className="space-y-1.5 pt-2">
              <div className="flex justify-between text-[11px] font-light text-zinc-400">
                <span>Avoided intake</span>
                <span className={comparison.diffPm25Ug > 0 ? 'text-emerald-300' : 'text-zinc-400'}>
                  {comparison.diffPm25Ug > 0
                    ? `-${comparison.diffPm25Ug.toLocaleString()} µg/day`
                    : '0 µg/day'}
                </span>
              </div>

              <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden flex">
                <div
                  className="h-full bg-emerald-400/80 transition-all duration-500"
                  style={{
                    width: `${Math.min(
                      Math.max((comparison.simulated.dailyPm25IntakeUg / (comparison.baseline.dailyPm25IntakeUg || 1)) * 100, 5),
                      100
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>

            {/* Metric 2: Daily CO2 Footprint */}
            <div className="space-y-3 rounded-[20px] glass-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-light text-zinc-400">
                Daily carbon emissions
              </span>
              {comparison.percentCo2Reduction > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 border border-sky-400/30 px-2.5 py-0.5 text-xs font-normal text-sky-300">
                  <TrendingDown className="h-3 w-3" strokeWidth={1.25} />
                  -{comparison.percentCo2Reduction}% CO₂
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-white/5 border border-white/10 px-2.5 py-0.5 text-xs font-light text-zinc-400">
                  No change
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <span className="text-[11px] font-light text-zinc-500 block">Current habits</span>
                <span className="text-3xl font-extralight tabular-nums text-zinc-300">
                  {comparison.baseline.dailyCo2Kg}{' '}
                  <span className="text-xs font-light text-zinc-500">kg CO₂</span>
                </span>
              </div>

              <div>
                <span className="text-[11px] font-light text-sky-300 block">What-If scenario</span>
                <span className="text-3xl font-extralight tabular-nums text-white">
                  {comparison.simulated.dailyCo2Kg}{' '}
                  <span className="text-xs font-light text-zinc-400">kg CO₂</span>
                </span>
              </div>
            </div>

            <div className="space-y-1.5 pt-2">
              <div className="flex justify-between text-[11px] font-light text-zinc-400">
                <span>Emissions spared</span>
                <span className={comparison.diffCo2Kg > 0 ? 'text-sky-300' : 'text-zinc-400'}>
                  {comparison.diffCo2Kg > 0
                    ? `${comparison.diffCo2Kg} kg CO₂/day`
                    : '0 kg CO₂/day'}
                </span>
              </div>

              <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden flex">
                <div
                  className="h-full bg-sky-400/80 transition-all duration-500"
                  style={{
                    width: `${Math.min(
                      Math.max((comparison.simulated.dailyCo2Kg / (comparison.baseline.dailyCo2Kg || 1)) * 100, 5),
                      100
                    )}%`,
                  }}
                />
              </div>
            </div>
            </div>
          </div>

          {/* Equivalents */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-[20px] glass-surface p-4 space-y-1">
              <span className="text-[11px] font-light text-zinc-400 flex items-center gap-1.5">
                <Cigarette className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />
                Cigarettes spared
              </span>
              <span className="text-2xl font-extralight tabular-nums text-white block">
                ~{Number((comparison.diffPm25Ug / 22).toFixed(1))}{' '}
                <span className="text-xs font-light text-zinc-500">cigs/day</span>
              </span>
            </div>

            <div className="rounded-[20px] glass-surface p-4 space-y-1">
              <span className="text-[11px] font-light text-zinc-400 flex items-center gap-1.5">
                <TreePine className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />
                Tree-days carbon
              </span>
              <span className="text-2xl font-extralight tabular-nums text-white block">
                ~{Number((comparison.diffCo2Kg / 0.16).toFixed(1))}{' '}
                <span className="text-xs font-light text-zinc-500">tree-days</span>
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
