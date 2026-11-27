'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  UserProfile,
  AirForecastData,
  PlanResponse,
  SimulationScenario,
} from '@/types';
import { AqiBoxHero } from '../ui/AqiBoxHero';
import { getHouseholdHealthAdvisory } from '@/lib/aqi';
import { simulateWhatIfComparison } from '@/lib/impact';
import { Sparkles, ArrowRight } from 'lucide-react';
import { SafeMarkdown } from '@/components/ui/SafeMarkdown';

interface TodayScreenProps {
  profile: UserProfile | null;
  airData: AirForecastData;
  plan: PlanResponse | null;
  isLoadingPlan: boolean;
  isRefreshingAir: boolean;
  onRefreshAir: () => void;
  onRefreshPlan: () => void;
  onOpenProfile: () => void;
  onAskQuestion: (question: string) => void;
}

export function TodayScreen({
  profile,
  airData,
  plan,
  isLoadingPlan,
  isRefreshingAir,
  onRefreshAir,
  onRefreshPlan,
  onOpenProfile,
  onAskQuestion,
}: TodayScreenProps) {
  const current = airData.current;
  const advisory = getHouseholdHealthAdvisory(profile, current);
  const ambient = current.pm2_5 > 0 ? current.pm2_5 : 120;

  // Inline What-If quick toggles — initialized strictly to user's CURRENT habits (0% change)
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
    return simulateWhatIfComparison(profile, scenario, ambient);
  }, [profile, ambient, useMetro, useN95, useBoxFan, useInduction]);

  const [askInput, setAskInput] = useState('');

  const householdTags = useMemo(() => {
    const tags: string[] = [];
    if (profile?.household.hasKids) tags.push('Children');
    if (profile?.household.hasElderly) tags.push('Elderly');
    if (profile?.household.hasAsthmaOrHeart) tags.push('Asthma / heart');
    if (profile?.household.isPregnant) tags.push('Pregnant');
    if (profile?.commute) {
      tags.push(`${profile.commute.mode.replace('_', '-')}, ${profile.commute.distanceKm} km`);
    }
    return tags.slice(0, 3);
  }, [profile]);

  const pmRatioPct = Math.min(
    100,
    Math.max(
      10,
      Math.round(
        (comparison.simulated.dailyPm25IntakeUg /
          (comparison.baseline.dailyPm25IntakeUg || 1)) *
          100
      )
    )
  );
  const co2RatioPct = Math.min(
    100,
    Math.max(
      10,
      Math.round(
        (comparison.simulated.dailyCo2Kg / (comparison.baseline.dailyCo2Kg || 1)) * 100
      )
    )
  );

  const handleSubmitAsk = (e: React.FormEvent) => {
    e.preventDefault();
    const q = askInput.trim();
    if (!q) return;
    setAskInput('');
    onAskQuestion(q);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* TOP: FULL-WIDTH HERO AQI BOX */}
      <AqiBoxHero
        profile={profile}
        airData={airData}
        onOpenProfile={onOpenProfile}
        onRefresh={() => {
          onRefreshAir();
          onRefreshPlan();
        }}
        isRefreshing={isRefreshingAir || isLoadingPlan}
      />

      {/* ROW 1 BELOW HERO: Household Card (1/4) + Today's Plan (3/4, 4 tiles per row) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Household Card (1/4 = 3 cols) */}
        <section
          id="demo-household-alert"
          aria-label="Household Health Alert"
          className="lg:col-span-3 glass-card p-6 flex flex-col justify-between gap-5"
        >
          <div className="space-y-4">
            <span className="text-xs font-light text-zinc-400 block">Your household</span>

            <div className="space-y-2">
              <h2 className="text-lg font-normal text-white leading-snug tracking-tight">
                {advisory.headline}
              </h2>
              <SafeMarkdown
                content={advisory.advisory}
                className="text-xs font-light text-zinc-400 leading-relaxed"
              />
            </div>

            {advisory.vulnerabilityWarning && (
              <div className="rounded-2xl bg-amber-500/[0.06] border border-amber-500/20 p-3.5 space-y-1">
                <span className="text-xs font-normal text-amber-300 block">
                  Household alert
                </span>
                <SafeMarkdown
                  content={advisory.vulnerabilityWarning}
                  className="text-xs font-light text-zinc-200 leading-relaxed"
                />
              </div>
            )}
          </div>

          {householdTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2">
              {householdTags.map((tag, i) => (
                <span
                  key={i}
                  className="rounded-full bg-white/[0.04] border border-white/[0.08] px-2.5 py-1 text-[11px] font-light text-zinc-300 capitalize"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </section>

        {/* Today's Plan Card (3/4 = 9 cols, 4 tiles per row) */}
        <section
          aria-label="Today's Time-Blocked Plan"
          className="lg:col-span-9 glass-card p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-normal text-white tracking-tight">
                Today&apos;s plan
              </h2>
              {plan && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] border border-white/[0.1] px-2.5 py-0.5 text-[11px] font-light text-zinc-300">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor:
                        plan.generatedBy === 'gemini' ? '#38bdf8' : '#f59e0b',
                    }}
                  />
                  {plan.generatedBy === 'gemini' ? 'Gemini · personalised' : 'Offline plan'}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onRefreshPlan}
              disabled={isLoadingPlan}
              className="flex items-center gap-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.09] px-3.5 py-1.5 text-xs font-light text-zinc-200 transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <Sparkles className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.25} />
              <span>{isLoadingPlan ? 'Updating...' : 'Regenerate'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
            {isLoadingPlan && (!plan?.routine || plan.routine.length === 0) ? (
              <>
                <div className="sm:col-span-2 xl:col-span-4 flex items-center gap-2.5 text-xs font-light text-zinc-300 pb-1">
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border border-white/25 border-t-sky-400" />
                  <span>Generating your plan…</span>
                </div>
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-3 animate-pulse"
                  >
                    <div className="h-3 w-20 rounded bg-white/10" />
                    <div className="h-4 w-5/6 rounded bg-white/15" />
                    <div className="h-3 w-full rounded bg-white/10" />
                    <div className="h-3 w-2/3 rounded bg-white/10" />
                  </div>
                ))}
              </>
            ) : plan?.routine && plan.routine.length > 0 ? (
              plan.routine.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.08] p-4 flex flex-col justify-between gap-3 transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-light text-zinc-400 tabular-nums">
                      {item.timeRange}
                    </div>
                    <h3 className="text-sm font-normal text-white leading-snug">
                      {item.action}
                    </h3>
                    <p className="text-xs font-light text-zinc-400 leading-relaxed">
                      {item.why}
                    </p>
                  </div>

                  <div className="pt-2 text-[11px] font-light text-emerald-300">
                    {item.impact}
                  </div>
                </div>
              ))
            ) : (
              <div className="sm:col-span-2 xl:col-span-4 p-8 text-center rounded-2xl bg-white/[0.03] border border-white/[0.08] text-xs font-light text-zinc-400">
                Click &ldquo;Regenerate&rdquo; to build your time-blocked plan.
              </div>
            )}
          </div>
        </section>
      </div>

      {/* ROW 2 BELOW HERO: What-If (2/3 = 8 cols) + Ask SVAS (1/3 = 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* What-If Quick Simulator (2/3) */}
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

          {/* Toggle Pills */}
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Metro instead of current commute', active: useMetro, toggle: () => setUseMetro(!useMetro) },
              { label: 'N95 on commute', active: useN95, toggle: () => setUseN95(!useN95) },
              { label: 'DIY box fan at night', active: useBoxFan, toggle: () => setUseBoxFan(!useBoxFan) },
              { label: 'Induction cooking', active: useInduction, toggle: () => setUseInduction(!useInduction) },
            ].map((pill, idx) => (
              <button
                key={idx}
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

          {/* Two Metric Comparison Boxes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-3">
              <span className="text-xs font-light text-zinc-400 block">
                PM2.5 you inhale today
              </span>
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

        {/* Ask SVAS Quick Launcher (1/3) — no hardcoded fake answer, opens real chat */}
        <section
          aria-label="Ask SVAS Quick Chat"
          className="lg:col-span-4 glass-card p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-2">
            <h2 className="text-xl font-normal text-white tracking-tight">Ask SVAS</h2>
            <p className="text-xs font-light text-zinc-400 leading-relaxed">
              Ask about outdoor play, window ventilation, masks, or indoor air quality in{' '}
              {profile?.city || 'your city'}. Answers are generated live from today&apos;s forecast.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                'Safe to open windows?',
                'Can kids play outside today?',
                'हिंदी में बताओ',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onAskQuestion(prompt)}
                  className="rounded-full bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] px-3 py-1.5 text-[11px] font-light text-zinc-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleSubmitAsk}
              className="flex items-center gap-2 rounded-full bg-white/[0.04] border border-white/[0.09] pl-4 pr-1.5 py-1.5"
            >
              <input
                type="text"
                value={askInput}
                onChange={(e) => setAskInput(e.target.value)}
                placeholder="Ask about today's air..."
                aria-label="Ask SVAS a question about today's air"
                className="flex-1 bg-transparent text-xs font-light text-white placeholder-zinc-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!askInput.trim()}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-zinc-900 hover:bg-zinc-200 transition-colors disabled:opacity-40 shrink-0"
                aria-label="Open chat and send question"
              >
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
