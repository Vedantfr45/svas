import { useState, useCallback, useRef } from 'react';
import { AirForecastData, PlanResponse, UserProfile } from '@/types';
import {
  clearCachedPlan,
  getLocationCacheKey,
  readValidCachedPlan,
  writeCachedPlan,
} from '@/hooks/usePlanCache';
import { logger } from '@/lib/logger';

/** Return value of the `usePlan` hook. */
export interface UsePlanResult {
  plan: PlanResponse | null;
  isLoadingPlan: boolean;
  hydratePlanFromCache: (profile: UserProfile | null) => void;
  invalidatePlanForLocationChange: () => void;
  ensurePlanForCity: (profile: UserProfile, airData: AirForecastData) => void;
  loadPlan: (
    profile: UserProfile,
    airData: AirForecastData,
    force?: boolean
  ) => Promise<void>;
}

/**
 * Manage daily Gemini plan generation, city-keyed caching, stale-request guarding,
 * and a single silent background retry if a rule-based fallback is returned.
 */
export function usePlan(): UsePlanResult {
  const [plan, setPlan] = useState<PlanResponse | null>(null);
  const [isLoadingPlan, setIsLoadingPlan] = useState(false);

  const requestIdRef = useRef(0);
  const requestedForRef = useRef('');
  const planRef = useRef<PlanResponse | null>(null);
  const cacheKeyRef = useRef('');
  const bgRetriedForRef = useRef('');

  const hydratePlanFromCache = useCallback((profile: UserProfile | null): void => {
    const cached = readValidCachedPlan(profile);
    if (cached) {
      const locKey = getLocationCacheKey(profile);
      setPlan(cached);
      planRef.current = cached;
      cacheKeyRef.current = locKey;
      requestedForRef.current = locKey;
    } else {
      setPlan(null);
      planRef.current = null;
    }
  }, []);

  const invalidatePlanForLocationChange = useCallback((): void => {
    clearCachedPlan();
    setPlan(null);
    planRef.current = null;
    cacheKeyRef.current = '';
    requestedForRef.current = '';
    requestIdRef.current += 1;
  }, []);

  const loadPlan = useCallback(
    async (
      currentProfile: UserProfile,
      currentAir: AirForecastData,
      force: boolean = false
    ): Promise<void> => {
      const locKey = getLocationCacheKey(currentProfile);
      if (!force && requestedForRef.current === locKey) {
        return;
      }

      const requestId = ++requestIdRef.current;
      requestedForRef.current = locKey;
      setIsLoadingPlan(true);

      const payload = JSON.stringify({
        profile: currentProfile,
        hourly: currentAir.hourly,
        current: currentAir.current,
      });

      try {
        const res = await fetch('/api/plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
        });
        if (!res.ok) throw new Error(`Plan API error: ${res.status}`);
        const planData = (await res.json()) as PlanResponse;

        if (requestId !== requestIdRef.current) return;

        setPlan(planData);
        planRef.current = planData;
        cacheKeyRef.current = locKey;

        if (planData.generatedBy === 'gemini') {
          writeCachedPlan(currentProfile, planData);
        } else {
          clearCachedPlan();
          if (bgRetriedForRef.current !== locKey) {
            bgRetriedForRef.current = locKey;
            const retryRequestId = requestId;
            fetch('/api/plan', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: payload,
            })
              .then((r) => (r.ok ? (r.json() as Promise<PlanResponse>) : null))
              .then((retryPlan) => {
                if (
                  retryPlan &&
                  retryPlan.generatedBy === 'gemini' &&
                  retryRequestId === requestIdRef.current
                ) {
                  setPlan(retryPlan);
                  planRef.current = retryPlan;
                  cacheKeyRef.current = locKey;
                  writeCachedPlan(currentProfile, retryPlan);
                }
              })
              .catch(() => {
                // Keep visible fallback plan on silent retry failure.
              });
          }
        }
      } catch (err: unknown) {
        logger.error('PlanHook', 'Error fetching plan', err);
        if (requestId === requestIdRef.current) {
          requestedForRef.current = '';
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setIsLoadingPlan(false);
        }
      }
    },
    []
  );

  const ensurePlanForCity = useCallback(
    (profile: UserProfile, airData: AirForecastData): void => {
      const locKey = getLocationCacheKey(profile);
      const hasValid =
        planRef.current?.generatedBy === 'gemini' && cacheKeyRef.current === locKey;
      if (!hasValid) {
        void loadPlan(profile, airData, false);
      }
    },
    [loadPlan]
  );

  return {
    plan,
    isLoadingPlan,
    hydratePlanFromCache,
    invalidatePlanForLocationChange,
    ensurePlanForCity,
    loadPlan,
  };
}
