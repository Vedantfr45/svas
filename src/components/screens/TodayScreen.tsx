'use client';

import React, { useState } from 'react';
import { UserProfile, AirForecastData, PlanResponse } from '@/types';
import { AqiBoxHero } from '../ui/AqiBoxHero';
import { getHouseholdHealthAdvisory } from '@/lib/aqi';
import { Sparkles, ArrowRight } from 'lucide-react';
import { SafeMarkdown } from '@/components/ui/SafeMarkdown';
import { TodayWhatIfCard } from './TodayWhatIfCard';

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

/**
 * Primary Today dashboard combining the live AQI Hero, household advisory,
 * Gemini time-blocked plan, What-If preview, and Ask SVAS quick launcher.
 */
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
}: TodayScreenProps): React.ReactElement {
  const [askInput, setAskInput] = useState('');
  const advisory = getHouseholdHealthAdvisory(profile, airData.current);

  const householdTags: string[] = [];
  if (profile?.household.hasKids) householdTags.push('Children');
  if (profile?.household.hasElderly) householdTags.push('Elderly');
  if (profile?.household.hasAsthmaOrHeart) householdTags.push('Asthma / Heart');
  if (profile?.household.isPregnant) householdTags.push('Pregnant');
  if (profile) {
    householdTags.push(
      `${profile.commute.mode.replace('_', '-')}, ${profile.commute.distanceKm} Km`
    );
  }

  const handleSubmitAsk = (e: React.FormEvent): void => {
    e.preventDefault();
    const q = askInput.trim();
    if (!q) return;
    setAskInput('');
    onAskQuestion(q);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <TodayWhatIfCard profile={profile} ambientPm25={airData.current.pm2_5} />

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
