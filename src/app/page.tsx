'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { UserProfile, AirForecastData, PlanResponse, ActionItem } from '@/types';
import { Header } from '@/components/Header';
import { ActiveTab } from '@/components/Navigation';
import { OnboardingModal } from '@/components/OnboardingModal';
import { TodayScreen } from '@/components/screens/TodayScreen';
import { SimulatorScreen } from '@/components/screens/SimulatorScreen';
import { HacksScreen } from '@/components/screens/HacksScreen';
import { ChatScreen } from '@/components/screens/ChatScreen';
import { ImpactScreen } from '@/components/screens/ImpactScreen';
import { MedicalDisclaimer } from '@/components/ui/MedicalDisclaimer';
import { DemoTourModal, TOUR_STEPS } from '@/components/ui/DemoTourModal';
import { generateDefaultActions } from '@/lib/impact';

const PROFILE_STORAGE_KEY = 'svas_user_profile_v1';
const ACTIONS_STORAGE_KEY = 'svas_impact_actions_v1';
const PLAN_CACHE_KEY = 'svas_plan_cache_v3';
const LEGACY_PROFILE_KEY = 'haze_user_profile_v1';
const LEGACY_ACTIONS_KEY = 'haze_impact_actions_v1';
const LEGACY_PLAN_KEY = 'haze_plan_cache_v2';
const MAX_PLAN_CACHE_AGE_MS = 6 * 60 * 60 * 1000; // 6 hours

interface CachedPlanEntry {
  plan: PlanResponse;
  city: string;
  cacheKey: string;
  cachedAt: number;
}

function getLocationCacheKey(prof: UserProfile | null): string {
  const city = (prof?.city ?? 'Delhi').trim().toLowerCase();
  const lat = (prof?.coordinates.lat ?? 28.6139).toFixed(2);
  const lon = (prof?.coordinates.lon ?? 77.209).toFixed(2);
  return `${city}_${lat}_${lon}`;
}

export default function HomePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [hasLoadedStorage, setHasLoadedStorage] = useState(false);
  const [airData, setAirData] = useState<AirForecastData | null>(null);
  const [plan, setPlan] = useState<PlanResponse | null>(null);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [pendingChatPrompt, setPendingChatPrompt] = useState<string | null>(null);

  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isRefreshingAir, setIsRefreshingAir] = useState(false);
  const [isLoadingPlan, setIsLoadingPlan] = useState(false);

  // Demo spotlight tour state
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState(0);

  // Request deduplication & stale-response guards
  const airRequestIdRef = useRef(0);
  const airInFlightKeyRef = useRef<string>('');
  const airInFlightPromiseRef = useRef<Promise<AirForecastData | null> | null>(null);

  const planRequestIdRef = useRef(0);
  const planRequestedForRef = useRef<string>('');
  const planRef = useRef<PlanResponse | null>(null);
  const planCacheKeyRef = useRef<string>('');
  const planBgRetriedForRef = useRef<string>('');

  // 1. Initial Load from LocalStorage (with haze_* -> svas_* migration)
  useEffect(() => {
    try {
      const legacyProfile = localStorage.getItem(LEGACY_PROFILE_KEY);
      if (legacyProfile && !localStorage.getItem(PROFILE_STORAGE_KEY)) {
        localStorage.setItem(PROFILE_STORAGE_KEY, legacyProfile);
      }
      localStorage.removeItem(LEGACY_PROFILE_KEY);

      const legacyActions = localStorage.getItem(LEGACY_ACTIONS_KEY);
      if (legacyActions && !localStorage.getItem(ACTIONS_STORAGE_KEY)) {
        localStorage.setItem(ACTIONS_STORAGE_KEY, legacyActions);
      }
      localStorage.removeItem(LEGACY_ACTIONS_KEY);

      localStorage.removeItem('haze_plan_cache_v1');
      localStorage.removeItem(LEGACY_PLAN_KEY);

      let initialProfile: UserProfile | null = null;
      const storedProfile = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (storedProfile) {
        initialProfile = JSON.parse(storedProfile);
        setProfile(initialProfile);
      } else {
        setIsOnboardingOpen(true);
      }

      const storedActions = localStorage.getItem(ACTIONS_STORAGE_KEY);
      if (storedActions) {
        setActions(JSON.parse(storedActions));
      }

      const expectedCacheKey = getLocationCacheKey(initialProfile);
      const rawCachedPlan = localStorage.getItem(PLAN_CACHE_KEY);
      if (rawCachedPlan) {
        try {
          const parsed = JSON.parse(rawCachedPlan);
          const planData: PlanResponse | null = parsed.plan || (parsed.routine ? parsed : null);
          const cachedCity: string = parsed.city || '';
          const cachedLocKey: string = parsed.cacheKey || '';
          const cachedAt: number = parsed.cachedAt || 0;
          const now = Date.now();

          const isRuleBased = !planData || planData.generatedBy === 'rule-based';
          const isExpired = !cachedAt || now - cachedAt > MAX_PLAN_CACHE_AGE_MS;
          const isDifferentCity =
            (cachedLocKey && cachedLocKey !== expectedCacheKey) ||
            Boolean(
              initialProfile?.city &&
                cachedCity &&
                initialProfile.city.toLowerCase() !== cachedCity.toLowerCase()
            );

          if (isRuleBased || isExpired || isDifferentCity) {
            localStorage.removeItem(PLAN_CACHE_KEY);
            setPlan(null);
            planRef.current = null;
          } else if (planData && planData.generatedBy === 'gemini') {
            setPlan(planData);
            planRef.current = planData;
            planCacheKeyRef.current = expectedCacheKey;
            planRequestedForRef.current = expectedCacheKey;
          }
        } catch (err) {
          console.warn('Failed parsing cached plan:', err);
          localStorage.removeItem(PLAN_CACHE_KEY);
        }
      }
    } catch (err) {
      console.warn('Failed reading from localStorage:', err);
    } finally {
      setHasLoadedStorage(true);
    }
  }, []);

  // 2. Fetch Air Quality Data (deduplicated + ignores stale responses)
  const loadAirData = useCallback(async (prof: UserProfile | null, force: boolean = false) => {
    const locKey = getLocationCacheKey(prof);

    if (!force && airInFlightKeyRef.current === locKey && airInFlightPromiseRef.current) {
      return airInFlightPromiseRef.current;
    }

    const requestId = ++airRequestIdRef.current;
    airInFlightKeyRef.current = locKey;
    setIsRefreshingAir(true);

    const lat = prof?.coordinates.lat ?? 28.6139;
    const lon = prof?.coordinates.lon ?? 77.209;
    const city = prof?.city ?? 'Delhi';

    const fetchPromise = (async (): Promise<AirForecastData | null> => {
      try {
        const res = await fetch(
          `/api/air-quality?lat=${lat}&lon=${lon}&city=${encodeURIComponent(city)}`
        );
        if (!res.ok) throw new Error('Air quality fetch failed');
        const data: AirForecastData = await res.json();

        // Ignore stale response if a newer location request started
        if (requestId !== airRequestIdRef.current) {
          return null;
        }
        setAirData(data);
        return data;
      } catch (err) {
        console.error('Air data fetch error:', err);
        return null;
      } finally {
        if (requestId === airRequestIdRef.current) {
          airInFlightKeyRef.current = '';
          airInFlightPromiseRef.current = null;
          setIsRefreshingAir(false);
        }
      }
    })();

    airInFlightPromiseRef.current = fetchPromise;
    return fetchPromise;
  }, []);

  // 3. Fetch AI Plan (deduplicated + ignores stale responses + city-keyed cache)
  const loadPlan = useCallback(
    async (currentProfile: UserProfile, currentAir: AirForecastData, force: boolean = false) => {
      const locKey = getLocationCacheKey(currentProfile);
      if (!force && planRequestedForRef.current === locKey) {
        return;
      }

      const requestId = ++planRequestIdRef.current;
      planRequestedForRef.current = locKey;
      setIsLoadingPlan(true);

      try {
        const res = await fetch('/api/plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            profile: currentProfile,
            hourly: currentAir.hourly,
            current: currentAir.current,
          }),
        });

        if (!res.ok) throw new Error(`Plan API error: ${res.status}`);
        const planData: PlanResponse = await res.json();

        // Ignore stale plan response if city changed while request was in flight
        if (requestId !== planRequestIdRef.current) {
          return;
        }

        setPlan(planData);
        planRef.current = planData;
        planCacheKeyRef.current = locKey;

        if (planData.generatedBy === 'gemini') {
          const cacheEntry: CachedPlanEntry = {
            plan: planData,
            city: currentProfile.city,
            cacheKey: locKey,
            cachedAt: Date.now(),
          };
          localStorage.setItem(PLAN_CACHE_KEY, JSON.stringify(cacheEntry));
        } else {
          localStorage.removeItem(PLAN_CACHE_KEY);

          // Silently retry Gemini once in the background and swap in when it succeeds
          if (planBgRetriedForRef.current !== locKey) {
            planBgRetriedForRef.current = locKey;
            const retryRequestId = requestId;
            fetch('/api/plan', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                profile: currentProfile,
                hourly: currentAir.hourly,
                current: currentAir.current,
              }),
            })
              .then((r) => (r.ok ? r.json() : null))
              .then((retryPlan: PlanResponse | null) => {
                if (
                  retryPlan &&
                  retryPlan.generatedBy === 'gemini' &&
                  retryRequestId === planRequestIdRef.current
                ) {
                  setPlan(retryPlan);
                  planRef.current = retryPlan;
                  planCacheKeyRef.current = locKey;
                  const cacheEntry: CachedPlanEntry = {
                    plan: retryPlan,
                    city: currentProfile.city,
                    cacheKey: locKey,
                    cachedAt: Date.now(),
                  };
                  localStorage.setItem(PLAN_CACHE_KEY, JSON.stringify(cacheEntry));
                }
              })
              .catch(() => {
                // Silent background retry failure; keep visible fallback plan
              });
          }
        }
      } catch (err) {
        console.error('Error fetching plan:', err);
        if (requestId === planRequestIdRef.current) {
          planRequestedForRef.current = '';
        }
      } finally {
        if (requestId === planRequestIdRef.current) {
          setIsLoadingPlan(false);
        }
      }
    },
    []
  );

  // 4. Coordinate air quality -> actions -> plan ONLY after localStorage has loaded
  useEffect(() => {
    if (!hasLoadedStorage) return;

    let isMounted = true;
    const locKey = getLocationCacheKey(profile);

    loadAirData(profile, false).then((data) => {
      if (!isMounted || !data) return;

      // Keep actions scaled to the current city's live PM2.5 while preserving completed flags
      setActions((prev) => {
        const fresh = generateDefaultActions(profile, data.current.pm2_5);
        const completedIds = new Set(prev.filter((a) => a.completed).map((a) => a.id));
        const merged = fresh.map((item) => ({
          ...item,
          completed: completedIds.has(item.id),
        }));
        localStorage.setItem(ACTIONS_STORAGE_KEY, JSON.stringify(merged));
        return merged;
      });

      if (profile) {
        const hasValidGeminiPlanForCity =
          planRef.current?.generatedBy === 'gemini' && planCacheKeyRef.current === locKey;
        if (!hasValidGeminiPlanForCity) {
          loadPlan(profile, data, false);
        }
      }
    });

    return () => {
      isMounted = false;
    };
  }, [hasLoadedStorage, profile?.city, profile?.coordinates.lat, profile?.coordinates.lon, loadAirData, loadPlan]);

  // 5. Handle Save Profile from Wizard (never build plan from old city's airData!)
  const handleSaveProfile = (newProfile: UserProfile) => {
    const prevKey = getLocationCacheKey(profile);
    const nextKey = getLocationCacheKey(newProfile);
    const locationChanged = prevKey !== nextKey;

    setProfile(newProfile);
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(newProfile));

    if (locationChanged) {
      // Clear stale plan immediately; let useEffect fetch new city's air quality FIRST, then plan
      localStorage.removeItem(PLAN_CACHE_KEY);
      setPlan(null);
      planRef.current = null;
      planCacheKeyRef.current = '';
      planRequestedForRef.current = '';
      planRequestIdRef.current += 1;
    } else if (airData) {
      // Same city: safe to update actions and regenerate plan immediately with current airData
      const newActions = generateDefaultActions(newProfile, airData.current.pm2_5);
      setActions(newActions);
      localStorage.setItem(ACTIONS_STORAGE_KEY, JSON.stringify(newActions));
      loadPlan(newProfile, airData, true);
    }
  };

  const handleToggleAction = (id: string) => {
    setActions((prev) => {
      const updated = prev.map((a) =>
        a.id === id ? { ...a, completed: !a.completed, dateCompleted: new Date().toISOString() } : a
      );
      localStorage.setItem(ACTIONS_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const handleResetActions = () => {
    if (!airData) return;
    const freshActions = generateDefaultActions(profile, airData.current.pm2_5);
    setActions(freshActions);
    localStorage.setItem(ACTIONS_STORAGE_KEY, JSON.stringify(freshActions));
  };

  const handleAskFromPreview = (question: string) => {
    setPendingChatPrompt(question);
    setActiveTab('ask');
  };

  // Demo spotlight tour handlers
  const handleStartTour = () => {
    setTourStepIndex(0);
    setActiveTab(TOUR_STEPS[0].tab);
    setIsTourOpen(true);
  };

  const handleNextTourStep = () => {
    if (tourStepIndex < TOUR_STEPS.length - 1) {
      const nextIdx = tourStepIndex + 1;
      setTourStepIndex(nextIdx);
      setActiveTab(TOUR_STEPS[nextIdx].tab);
    } else {
      setIsTourOpen(false);
    }
  };

  const handlePrevTourStep = () => {
    if (tourStepIndex > 0) {
      const prevIdx = tourStepIndex - 1;
      setTourStepIndex(prevIdx);
      setActiveTab(TOUR_STEPS[prevIdx].tab);
    }
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-[#0c1a2c] to-[#0e141b] text-zinc-100 pb-16 overflow-x-hidden">
      {/* Soft blurred blue and grey glows in background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-24 left-[14%] h-[420px] w-[640px] rounded-full bg-sky-500 opacity-[0.07] blur-[130px] animate-ambient-drift" />
        <div
          className="absolute top-[40%] right-[12%] h-[380px] w-[580px] rounded-full bg-slate-300 opacity-[0.05] blur-[140px] animate-ambient-drift"
          style={{ animationDelay: '-14s' }}
        />
      </div>

      {/* Header */}
      <Header
        profile={profile}
        currentAir={airData?.current || null}
        onOpenProfile={() => setIsOnboardingOpen(true)}
        onStartDemo={handleStartTour}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
      />

      {/* Main Content Area */}
      <main className="relative z-10 fluid-container py-6 space-y-6">
        {airData ? (
          <>
            {activeTab === 'today' && (
              <TodayScreen
                profile={profile}
                airData={airData}
                plan={plan}
                isLoadingPlan={isLoadingPlan}
                isRefreshingAir={isRefreshingAir}
                onRefreshAir={() => loadAirData(profile, true)}
                onRefreshPlan={() => profile && airData && loadPlan(profile, airData, true)}
                onOpenProfile={() => setIsOnboardingOpen(true)}
                onAskQuestion={handleAskFromPreview}
              />
            )}

            {activeTab === 'simulator' && (
              <SimulatorScreen profile={profile} currentPm25={airData.current.pm2_5} />
            )}

            {activeTab === 'hacks' && <HacksScreen plan={plan} />}

            {activeTab === 'ask' && (
              <ChatScreen
                profile={profile}
                currentAir={airData.current}
                initialPrompt={pendingChatPrompt}
                onPromptConsumed={() => setPendingChatPrompt(null)}
              />
            )}

            {activeTab === 'impact' && (
              <ImpactScreen
                actions={actions}
                onToggleAction={handleToggleAction}
                onResetActions={handleResetActions}
              />
            )}
          </>
        ) : (
          <div className="flex h-[345px] flex-col items-center justify-center space-y-4 glass-card p-8">
            <div className="h-6 w-6 animate-spin rounded-full border border-white/20 border-t-white" />
            <p className="text-xs font-light text-zinc-400">
              Retrieving atmospheric parameters...
            </p>
          </div>
        )}

        <MedicalDisclaimer />
      </main>

      <DemoTourModal
        isOpen={isTourOpen}
        currentStepIndex={tourStepIndex}
        onNext={handleNextTourStep}
        onPrev={handlePrevTourStep}
        onClose={() => setIsTourOpen(false)}
      />

      <OnboardingModal
        isOpen={isOnboardingOpen}
        onClose={() => setIsOnboardingOpen(false)}
        onSaveProfile={handleSaveProfile}
        initialProfile={profile}
      />
    </div>
  );
}
