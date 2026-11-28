import { PlanResponse, UserProfile } from '@/types';
import {
  DEFAULT_CITY,
  DEFAULT_COORDINATES,
  MAX_PLAN_CACHE_AGE_MS,
  STORAGE_KEYS,
} from '@/lib/constants';
import { logger } from '@/lib/logger';

/** Serialized plan entry stored in localStorage. */
export interface CachedPlanEntry {
  plan: PlanResponse;
  city: string;
  cacheKey: string;
  cachedAt: number;
}

/** Build a stable cache key from a profile's city and rounded coordinates. */
export function getLocationCacheKey(profile: UserProfile | null): string {
  const city = (profile?.city ?? DEFAULT_CITY).trim().toLowerCase();
  const lat = (profile?.coordinates.lat ?? DEFAULT_COORDINATES.lat).toFixed(2);
  const lon = (profile?.coordinates.lon ?? DEFAULT_COORDINATES.lon).toFixed(2);
  return `${city}_${lat}_${lon}`;
}

/**
 * Parse and validate a cached plan JSON string against the expected location key
 * and maximum cache age. Returns `null` if stale, rule-based, malformed, or mismatched.
 */
export function parseValidCachedPlan(
  rawJson: string | null,
  profile: UserProfile | null,
  nowMs: number = Date.now()
): PlanResponse | null {
  if (!rawJson) return null;

  try {
    const parsed = JSON.parse(rawJson) as Partial<CachedPlanEntry> & Partial<PlanResponse>;
    const planData: PlanResponse | null =
      parsed.plan ?? (parsed.routine ? (parsed as PlanResponse) : null);

    if (!planData || planData.generatedBy !== 'gemini') {
      return null;
    }

    const expectedKey = getLocationCacheKey(profile);
    const cachedAt = parsed.cachedAt ?? 0;
    const isExpired = !cachedAt || nowMs - cachedAt > MAX_PLAN_CACHE_AGE_MS;
    if (isExpired) {
      return null;
    }

    const cachedCity = parsed.city ?? '';
    const cachedLocKey = parsed.cacheKey ?? '';
    const isDifferentCity =
      (Boolean(cachedLocKey) && cachedLocKey !== expectedKey) ||
      Boolean(
        profile?.city &&
          cachedCity &&
          profile.city.toLowerCase() !== cachedCity.toLowerCase()
      );

    return isDifferentCity ? null : planData;
  } catch (err: unknown) {
    logger.warn('PlanCache', 'Failed parsing cached plan', err);
    return null;
  }
}

/** Read and validate a cached Gemini plan from localStorage, clearing invalid entries. */
export function readValidCachedPlan(profile: UserProfile | null): PlanResponse | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(STORAGE_KEYS.planCache);
  const valid = parseValidCachedPlan(raw, profile);
  if (!valid && raw) {
    localStorage.removeItem(STORAGE_KEYS.planCache);
  }
  return valid;
}

/** Persist a Gemini-generated plan in localStorage keyed by city and coordinates. */
export function writeCachedPlan(profile: UserProfile, planData: PlanResponse): void {
  if (typeof window === 'undefined' || planData.generatedBy !== 'gemini') return;
  const entry: CachedPlanEntry = {
    plan: planData,
    city: profile.city,
    cacheKey: getLocationCacheKey(profile),
    cachedAt: Date.now(),
  };
  localStorage.setItem(STORAGE_KEYS.planCache, JSON.stringify(entry));
}

/** Remove any cached plan from localStorage. */
export function clearCachedPlan(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEYS.planCache);
}
