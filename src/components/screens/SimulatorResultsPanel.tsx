'use client';

import React from 'react';
import { SimulationComparison } from '@/types';
import { EXPOSURE_MODEL } from '@/lib/constants';
import { TrendingDown, Cigarette, TreePine } from 'lucide-react';

interface SimulatorResultsPanelProps {
  comparison: SimulationComparison;
  ambientPm25: number;
}

/**
 * Before-and-after comparison panel displaying simulated PM2.5 intake,
 * carbon emissions, and cigarette/tree-day equivalents.
 */
export function SimulatorResultsPanel({
  comparison,
  ambientPm25,
}: SimulatorResultsPanelProps): React.ReactElement {
  return (
    <section
      aria-label="Simulation Results"
      className="lg:col-span-7 min-[1440px]:col-span-8 space-y-5 glass-card p-6 sm:p-7"
    >
      <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
        <h2 className="text-xs font-light text-zinc-400">Before &amp; after comparison</h2>
        <span className="text-xs font-light tabular-nums text-zinc-300">
          Ambient: {Math.round(ambientPm25)} µg/m³
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3 rounded-[20px] glass-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-light text-zinc-400">Daily inhaled PM2.5 dose</span>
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
              <span className="text-[11px] font-light text-emerald-300 block">
                What-If scenario
              </span>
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
                    Math.max(
                      (comparison.simulated.dailyPm25IntakeUg /
                        (comparison.baseline.dailyPm25IntakeUg || 1)) *
                        100,
                      5
                    ),
                    100
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>

        <div className="space-y-3 rounded-[20px] glass-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-light text-zinc-400">Daily carbon emissions</span>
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
                    Math.max(
                      (comparison.simulated.dailyCo2Kg /
                        (comparison.baseline.dailyCo2Kg || 1)) *
                        100,
                      5
                    ),
                    100
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-[20px] glass-surface p-4 space-y-1">
          <span className="text-[11px] font-light text-zinc-400 flex items-center gap-1.5">
            <Cigarette className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />
            Cigarettes spared
          </span>
          <span className="text-2xl font-extralight tabular-nums text-white block">
            ~{Number((comparison.diffPm25Ug / EXPOSURE_MODEL.cigarettePm25EquivalentUg).toFixed(1))}{' '}
            <span className="text-xs font-light text-zinc-500">cigs/day</span>
          </span>
        </div>

        <div className="rounded-[20px] glass-surface p-4 space-y-1">
          <span className="text-[11px] font-light text-zinc-400 flex items-center gap-1.5">
            <TreePine className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />
            Tree-days carbon
          </span>
          <span className="text-2xl font-extralight tabular-nums text-white block">
            ~{Number((comparison.diffCo2Kg / EXPOSURE_MODEL.carCo2KgPerKm).toFixed(1))}{' '}
            <span className="text-xs font-light text-zinc-500">tree-days</span>
          </span>
        </div>
      </div>
    </section>
  );
}
