'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { UserProfile, CommuteMode, CookingFuel, SimulationScenario } from '@/types';
import { simulateWhatIfComparison } from '@/lib/impact';
import { SimulatorResultsPanel } from './SimulatorResultsPanel';
import { Car, Flame, Fan, ShieldCheck, Wind, RotateCcw, Sliders } from 'lucide-react';

interface SimulatorScreenProps {
  profile: UserProfile | null;
  currentPm25: number;
}

const COMMUTE_OPTIONS: readonly { id: CommuteMode; label: string }[] = [
  { id: 'metro_train', label: 'Metro (Train)' },
  { id: 'car_cab', label: 'Carpool / Cab' },
  { id: 'bus', label: 'Public Bus' },
  { id: 'two_wheeler', label: 'Two-Wheeler' },
  { id: 'walk_cycle', label: 'Walk / Cycle' },
  { id: 'wfh', label: 'Work From Home' },
];

const FUEL_OPTIONS: readonly { id: CookingFuel; label: string }[] = [
  { id: 'induction_electric', label: 'Induction / Electric' },
  { id: 'lpg', label: 'LPG Gas' },
  { id: 'piped_gas', label: 'Piped Natural Gas' },
  { id: 'chulha_biomass_kerosene', label: 'Biomass / Wood / Coal' },
];

interface ToggleSwitchRowProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}

function ToggleSwitchRow({
  icon,
  title,
  description,
  checked,
  onToggle,
}: ToggleSwitchRowProps): React.ReactElement {
  return (
    <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
      <div className="space-y-0.5">
        <div className="text-xs font-normal text-white flex items-center gap-1.5">
          {icon}
          {title}
        </div>
        <p className="text-[11px] font-light text-zinc-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        onClick={onToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border border-white/15 transition-colors p-0.5 ${
          checked ? 'bg-emerald-500/80' : 'bg-white/10'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-[18px] w-[18px] transform rounded-full bg-white transition duration-200 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

/**
 * Interactive "What-If" Smog Simulator allowing users to model daily exposure
 * and CO2 reductions from commute, cooking, and indoor filtration choices.
 */
export function SimulatorScreen({
  profile,
  currentPm25,
}: SimulatorScreenProps): React.ReactElement {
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

  const resetToProfile = (): void => {
    setScenario({
      commuteMode: profile?.commute.mode || 'two_wheeler',
      cookingFuel: profile?.cookingFuel || 'lpg',
      hasDiyBoxFan: profile?.ownsAirPurifier ?? false,
      wearsN95OnCommute: false,
      hasWetMopping: false,
    });
  };

  return (
    <div id="demo-what-if" className="space-y-6 animate-fadeIn">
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
            Toggle daily choices to simulate live changes in your personal inhaled PM2.5 intake
            (µg) and household CO₂ footprint (kg).
          </p>
        </div>

        <button
          type="button"
          onClick={resetToProfile}
          className="flex items-center gap-1.5 self-start sm:self-auto rounded-full bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2 text-xs font-light text-zinc-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <RotateCcw className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />
          <span>Reset to habits</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          aria-label="Simulation Controls"
          className="lg:col-span-5 min-[1440px]:col-span-4 space-y-6 glass-card p-6 sm:p-7"
        >
          <h2 className="text-xs font-light text-zinc-400 pb-3 border-b border-white/10">
            Simulated interventions
          </h2>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-normal text-white flex items-center gap-2">
                <Car className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />
                Commute transit mode
              </span>
              <span className="text-[11px] font-light text-zinc-500">
                Baseline: {profile?.commute.mode.replace('_', ' ')}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {COMMUTE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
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

          <div className="space-y-3 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-normal text-white flex items-center gap-2">
                <Flame className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />
                Cooking fuel source
              </span>
              <span className="text-[11px] font-light text-zinc-500">
                Baseline: {profile?.cookingFuel}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {FUEL_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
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

          <ToggleSwitchRow
            icon={<ShieldCheck className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />}
            title="Fitted N95 mask during transit"
            description="Filters >=95% of fine combustion particles"
            checked={scenario.wearsN95OnCommute}
            onToggle={() =>
              setScenario({ ...scenario, wearsN95OnCommute: !scenario.wearsN95OnCommute })
            }
          />

          <ToggleSwitchRow
            icon={<Fan className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />}
            title="DIY box fan + MERV-13 purifier"
            description="Budget clean-air delivery (CADR >250 m³/h)"
            checked={scenario.hasDiyBoxFan}
            onToggle={() => setScenario({ ...scenario, hasDiyBoxFan: !scenario.hasDiyBoxFan })}
          />

          <ToggleSwitchRow
            icon={<Wind className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />}
            title="Wet microfiber mopping (no dry sweeping)"
            description="Captures settled dust without resuspending it"
            checked={scenario.hasWetMopping}
            onToggle={() => setScenario({ ...scenario, hasWetMopping: !scenario.hasWetMopping })}
          />
        </section>

        <SimulatorResultsPanel comparison={comparison} ambientPm25={ambient} />
      </div>
    </div>
  );
}
