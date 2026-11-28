'use client';

import React from 'react';
import { ActionItem } from '@/types';
import { calculateImpactMetrics } from '@/lib/impact';
import { Check, Flame, Wind, Car, Cigarette, RotateCcw } from 'lucide-react';

interface ImpactScreenProps {
  actions: ActionItem[];
  onToggleAction: (id: string) => void;
  onResetActions: () => void;
}

export function ImpactScreen({ actions, onToggleAction, onResetActions }: ImpactScreenProps) {
  const metrics = calculateImpactMetrics(actions);

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-normal text-white tracking-tight">
            My smog defense impact
          </h1>
          <p className="text-xs sm:text-sm font-light text-zinc-400 max-w-2xl leading-relaxed">
            Every intervention lowers your family&apos;s inhaled dose and reduces city-wide emissions. Tick off actions completed today.
          </p>
        </div>

        <button
          onClick={onResetActions}
          className="flex items-center gap-1.5 self-start sm:self-auto rounded-full bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2 text-xs font-light text-zinc-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          <RotateCcw className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />
          <span>Reset for tomorrow</span>
        </button>
      </div>

      {/* Metrics Dashboard */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-6 space-y-2">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-light">Weekly PM avoided</span>
            <Wind className="h-4 w-4 text-emerald-400" strokeWidth={1.25} />
          </div>
          <div>
            <span className="text-4xl font-extralight tabular-nums text-white">
              {metrics.weeklyPmAvoidedUg.toLocaleString()}
            </span>
            <span className="text-xs font-light text-zinc-400 ml-1.5">µg</span>
          </div>
          <p className="text-[11px] font-light text-zinc-500">Direct inhalation avoided</p>
        </div>

        <div className="glass-card p-6 space-y-2">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-light">Weekly CO₂ prevented</span>
            <Flame className="h-4 w-4 text-sky-400" strokeWidth={1.25} />
          </div>
          <div>
            <span className="text-4xl font-extralight tabular-nums text-white">
              {metrics.weeklyCo2SavedKg}
            </span>
            <span className="text-xs font-light text-zinc-400 ml-1.5">kg CO₂</span>
          </div>
          <p className="text-[11px] font-light text-zinc-500">Commute &amp; fuel swaps</p>
        </div>

        <div className="glass-card p-6 space-y-2">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-light">Cigarette equivalence</span>
            <Cigarette className="h-4 w-4 text-zinc-400" strokeWidth={1.25} />
          </div>
          <div>
            <span className="text-4xl font-extralight tabular-nums text-white">
              ~{metrics.equivalentCigarettesAvoided}
            </span>
            <span className="text-xs font-light text-zinc-400 ml-1.5">cigs spared</span>
          </div>
          <p className="text-[11px] font-light text-zinc-500">~22 µg PM2.5 per smoke</p>
        </div>

        <div className="glass-card p-6 space-y-2">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-light">Tailpipe spared</span>
            <Car className="h-4 w-4 text-zinc-400" strokeWidth={1.25} />
          </div>
          <div>
            <span className="text-4xl font-extralight tabular-nums text-white">
              ~{metrics.carKmEquivalentSaved}
            </span>
            <span className="text-xs font-light text-zinc-400 ml-1.5">km drive</span>
          </div>
          <p className="text-[11px] font-light text-zinc-500">City basin emissions avoided</p>
        </div>
      </div>

      {/* Action Checklist */}
      <section aria-label="Daily Action Checklist" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-light text-zinc-400">
            Today&apos;s defense log
          </h2>
          <span className="text-xs font-light text-emerald-300 tabular-nums">
            {actions.filter((a) => a.completed).length} of {actions.length} completed
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 min-[1440px]:grid-cols-4 gap-4">
          {actions.map((action) => (
            <div
              key={action.id}
              onClick={() => onToggleAction(action.id)}
              className={`group flex items-center justify-between p-4 sm:p-5 glass-card cursor-pointer transition-colors ${
                action.completed ? 'opacity-70 bg-white/[0.02]' : 'hover:bg-white/[0.07]'
              }`}
            >
              <div className="flex items-center gap-3.5 flex-1 min-w-0 pr-4">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={action.completed}
                  aria-label={
                    action.completed
                      ? `Mark "${action.title}" as not done`
                      : `Mark "${action.title}" as done`
                  }
                  className={`h-6 w-6 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                    action.completed
                      ? 'bg-emerald-500/80 border-emerald-400 text-white'
                      : 'bg-white/5 border-white/20 text-transparent'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
                </button>

                <div className="space-y-0.5 min-w-0">
                  <h3
                    className={`text-sm font-normal tracking-tight ${
                      action.completed ? 'line-through text-zinc-500' : 'text-white'
                    }`}
                  >
                    {action.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-light text-zinc-400">
                    <span>{action.category}</span>
                    <span>·</span>
                    <span className="text-emerald-300">+{action.impactUgM3} µg spared</span>
                    {action.co2SavedKg > 0 && (
                      <>
                        <span>·</span>
                        <span className="text-sky-300">+{action.co2SavedKg} kg CO₂</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <span
                className={`text-[11px] font-light px-3 py-1 rounded-full shrink-0 border ${
                  action.completed
                    ? 'border-emerald-400/30 text-emerald-300 bg-emerald-500/10'
                    : 'border-white/10 text-zinc-400 bg-white/5'
                }`}
              >
                {action.completed ? 'Done' : 'Pending'}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
