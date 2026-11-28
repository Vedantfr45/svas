'use client';

import React, { useState, useEffect } from 'react';
import { UserProfile } from '@/types';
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
import { useProfile } from '@/hooks/useProfile';
import { useAirQuality } from '@/hooks/useAirQuality';
import { usePlan } from '@/hooks/usePlan';
import { getLocationCacheKey } from '@/hooks/usePlanCache';

/**
 * Root SVAS application shell composing profile persistence, live air-quality
 * telemetry, personalized Gemini plans, interactive simulator, and demo tour.
 */
export default function HomePage(): React.ReactElement {
  const {
    profile,
    actions,
    hasLoadedStorage,
    isOnboardingOpen,
    setIsOnboardingOpen,
    persistProfile,
    syncActionsForPm25,
    replaceActionsForPm25,
    toggleAction,
  } = useProfile();

  const { airData, isRefreshingAir, loadAirData } = useAirQuality();
  const {
    plan,
    isLoadingPlan,
    hydratePlanFromCache,
    invalidatePlanForLocationChange,
    ensurePlanForCity,
    loadPlan,
  } = usePlan();

  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [pendingChatPrompt, setPendingChatPrompt] = useState<string | null>(null);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState(0);

  useEffect(() => {
    if (!hasLoadedStorage) return;
    hydratePlanFromCache(profile);
    // Hydrate cache once after initial storage load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasLoadedStorage]);

  useEffect(() => {
    if (!hasLoadedStorage) return;
    let isMounted = true;

    void loadAirData(profile, false).then((data) => {
      if (!isMounted || !data) return;
      syncActionsForPm25(profile, data.current.pm2_5);
      if (profile) {
        ensurePlanForCity(profile, data);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [
    hasLoadedStorage,
    profile,
    loadAirData,
    syncActionsForPm25,
    ensurePlanForCity,
  ]);

  const handleSaveProfile = (newProfile: UserProfile): void => {
    const locationChanged = getLocationCacheKey(profile) !== getLocationCacheKey(newProfile);
    persistProfile(newProfile);

    if (locationChanged) {
      invalidatePlanForLocationChange();
    } else if (airData) {
      replaceActionsForPm25(newProfile, airData.current.pm2_5);
      void loadPlan(newProfile, airData, true);
    }
  };

  const handleResetActions = (): void => {
    if (!airData) return;
    replaceActionsForPm25(profile, airData.current.pm2_5);
  };

  const handleAskFromPreview = (question: string): void => {
    setPendingChatPrompt(question);
    setActiveTab('ask');
  };

  const handleStartTour = (): void => {
    setTourStepIndex(0);
    setActiveTab(TOUR_STEPS[0].tab);
    setIsTourOpen(true);
  };

  const handleNextTourStep = (): void => {
    if (tourStepIndex < TOUR_STEPS.length - 1) {
      const nextIdx = tourStepIndex + 1;
      setTourStepIndex(nextIdx);
      setActiveTab(TOUR_STEPS[nextIdx].tab);
    } else {
      setIsTourOpen(false);
    }
  };

  const handlePrevTourStep = (): void => {
    if (tourStepIndex > 0) {
      const prevIdx = tourStepIndex - 1;
      setTourStepIndex(prevIdx);
      setActiveTab(TOUR_STEPS[prevIdx].tab);
    }
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-[#0c1a2c] to-[#0e141b] text-zinc-100 pb-16 overflow-x-hidden">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-24 left-[14%] h-[420px] w-[640px] rounded-full bg-sky-500 opacity-[0.07] blur-[130px] animate-ambient-drift" />
        <div
          className="absolute top-[40%] right-[12%] h-[380px] w-[580px] rounded-full bg-slate-300 opacity-[0.05] blur-[140px] animate-ambient-drift"
          style={{ animationDelay: '-14s' }}
        />
      </div>

      <Header
        profile={profile}
        currentAir={airData?.current || null}
        onOpenProfile={() => setIsOnboardingOpen(true)}
        onStartDemo={handleStartTour}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
      />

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
                onRefreshAir={() => void loadAirData(profile, true)}
                onRefreshPlan={() => profile && airData && void loadPlan(profile, airData, true)}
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
                onToggleAction={toggleAction}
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
