'use client';

import React, { useState } from 'react';
import { PlanResponse } from '@/types';
import { ShieldCheck, ArrowRightLeft, Sparkles, AlertOctagon, CheckCircle } from 'lucide-react';

interface HacksScreenProps {
  plan: PlanResponse | null;
}

export function HacksScreen({ plan }: HacksScreenProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | 'indoor' | 'swaps' | 'myths'>('all');

  const indoorHacks = plan?.indoorHacks || [];
  const swaps = plan?.swaps || [];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="space-y-3">
        <h1 className="text-2xl sm:text-3xl font-normal text-white tracking-tight">
          Evidence-based hacks &amp; swaps
        </h1>
        <p className="text-xs sm:text-sm font-light text-zinc-400 max-w-2xl leading-relaxed">
          Tested environmental interventions for severe winter inversions, verified against airflow physics and combustion chemistry.
        </p>

        {/* Filter Tabs */}
        <div className="inline-flex rounded-full bg-white/5 backdrop-blur-xl border border-white/10 p-1 gap-1 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'indoor', label: 'Indoor Hacks' },
              { id: 'swaps', label: 'Low-Emission Swaps' },
              { id: 'myths', label: 'Debunked Myths' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveCategory(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs transition-colors shrink-0 ${
                activeCategory === tab.id
                  ? 'bg-white/15 text-white font-normal'
                  : 'text-zinc-400 font-light hover:text-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Indoor Hacks Section */}
      {(activeCategory === 'all' || activeCategory === 'indoor') && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-light text-zinc-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400" strokeWidth={1.25} />
            <h2>Indoor micro-environment interventions</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 min-[1440px]:grid-cols-4 gap-5">
            {indoorHacks.map((item, idx) => (
              <div
                key={idx}
                className="glass-card p-6 flex flex-col justify-between hover:bg-white/[0.07] transition-colors"
              >
                <div className="space-y-2.5">
                  <h3 className="text-base font-normal text-white tracking-tight">
                    {item.title}
                  </h3>
                  <p className="text-xs font-light text-zinc-400 leading-relaxed">
                    {item.why}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-white/10 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-light text-emerald-300">
                    <CheckCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.25} />
                    <span>{item.impact}</span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-light text-zinc-500">
                    <span>Protects: {item.protects}</span>
                    <span>Cost: {item.cost}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Swaps Section */}
      {(activeCategory === 'all' || activeCategory === 'swaps') && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-light text-zinc-400">
            <ArrowRightLeft className="h-4 w-4 text-sky-400" strokeWidth={1.25} />
            <h2>Low-emission daily swaps</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 min-[1440px]:grid-cols-4 gap-5">
            {swaps.map((item, idx) => (
              <div
                key={idx}
                className="glass-card p-6 flex flex-col justify-between hover:bg-white/[0.07] transition-colors"
              >
                <div className="space-y-2.5">
                  <h3 className="text-base font-normal text-white tracking-tight">
                    {item.title}
                  </h3>
                  <p className="text-xs font-light text-zinc-400 leading-relaxed">
                    {item.why}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-white/10 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-light text-sky-300">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={1.25} />
                    <span>{item.impact}</span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-light text-zinc-500">
                    <span>Beneficiary: {item.protects}</span>
                    <span>Effort: {item.effort}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Debunked Myths Section */}
      {(activeCategory === 'all' || activeCategory === 'myths') && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-light text-zinc-400">
            <AlertOctagon className="h-4 w-4 text-amber-400" strokeWidth={1.25} />
            <h2>Myths vs scientific ground truth</h2>
          </div>

          <div className="glass-card p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="space-y-1.5">
              <h3 className="text-base font-normal text-amber-200">
                Myth 1: &ldquo;Houseplants (Snake plants / Areca palms) purify indoor smog&rdquo;
              </h3>
              <p className="text-xs font-light leading-relaxed text-zinc-400">
                The 1989 NASA Clean Air Study was conducted in sealed 1-cubic-meter glass chambers. In real homes, the Clean Air Delivery Rate (CADR) of houseplants is essentially zero — matching a single ₹1,500 DIY box fan filter would require over 600 potted plants per bedroom.
              </p>
            </div>

            <div className="pt-4 lg:pt-0 lg:pl-6 border-t lg:border-t-0 lg:border-l border-white/[0.08] space-y-1.5">
              <h3 className="text-base font-normal text-amber-200">
                Myth 2: &ldquo;Dry broom sweeping (jhadu) cleans the room&rdquo;
              </h3>
              <p className="text-xs font-light leading-relaxed text-zinc-400">
                Dry broom bristles shatter and re-suspend settled PM10 and PM2.5 into breathing height for 3 to 4 hours. Always use wet microfiber mopping.
              </p>
            </div>

            <div className="pt-4 lg:pt-0 lg:pl-6 border-t lg:border-t-0 lg:border-l border-white/[0.08] space-y-1.5">
              <h3 className="text-base font-normal text-amber-200">
                Myth 3: &ldquo;Agarbatti (incense) and dhoop purify the air&rdquo;
              </h3>
              <p className="text-xs font-light leading-relaxed text-zinc-400">
                Burning incense emits polycyclic aromatic hydrocarbons (PAHs), benzene, and dense fine particulate matter, spiking indoor PM2.5 past 600 µg/m³ in closed winter rooms.
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
