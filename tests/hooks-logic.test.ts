import { describe, it, expect } from 'vitest';
import { getLocationCacheKey, parseValidCachedPlan } from '../src/hooks/usePlanCache';
import { mergePreservedActions } from '../src/hooks/useProfile';
import { buildWelcomeMessage } from '../src/hooks/useChat';
import { ActionItem, PlanResponse, UserProfile } from '../src/types';

const delhiProfile: UserProfile = {
  city: 'Delhi',
  coordinates: { lat: 28.6139, lon: 77.209 },
  household: {
    hasKids: true,
    hasElderly: false,
    hasAsthmaOrHeart: false,
    isPregnant: false,
    count: 3,
  },
  commute: { mode: 'two_wheeler', distanceKm: 12 },
  cookingFuel: 'lpg',
  heatingMethod: 'none',
  homeType: 'apartment_highrise',
  ownsAirPurifier: false,
  monthlyBudgetInr: 2500,
  preferredLanguage: 'en',
};

const sampleGeminiPlan: PlanResponse = {
  routine: [],
  indoorHacks: [],
  swaps: [],
  householdHealthSummary: 'Keep windows closed.',
  generatedBy: 'gemini',
};

describe('Hook pure logic helpers', () => {
  it('parseValidCachedPlan accepts matching fresh Gemini plan and rejects expired/wrong-city', () => {
    const now = 1_700_000_000_000;
    const raw = JSON.stringify({
      plan: sampleGeminiPlan,
      city: 'Delhi',
      cacheKey: getLocationCacheKey(delhiProfile),
      cachedAt: now - 60_000,
    });

    expect(parseValidCachedPlan(raw, delhiProfile, now)?.householdHealthSummary).toBe(
      'Keep windows closed.'
    );
    expect(parseValidCachedPlan(raw, delhiProfile, now + 7 * 3600 * 1000)).toBeNull();
    expect(
      parseValidCachedPlan(raw, { ...delhiProfile, city: 'Bengaluru' }, now)
    ).toBeNull();
  });

  it('mergePreservedActions retains completed flags across PM2.5 refreshes', () => {
    const prev: ActionItem[] = [
      {
        id: 'wear-n95-commute',
        title: 'N95',
        category: 'protection',
        description: '',
        why: '',
        impactUgM3: 50,
        co2SavedKg: 0,
        protects: 'All',
        completed: true,
      },
    ];
    const fresh: ActionItem[] = [
      { ...prev[0], impactUgM3: 140, completed: false },
      { ...prev[0], id: 'wet-mop-surfaces', completed: false },
    ];

    const merged = mergePreservedActions(prev, fresh);
    expect(merged[0].completed).toBe(true);
    expect(merged[0].impactUgM3).toBe(140);
    expect(merged[1].completed).toBe(false);
  });

  it('buildWelcomeMessage includes city context', () => {
    const msg = buildWelcomeMessage('Bengaluru');
    expect(msg.role).toBe('assistant');
    expect(msg.content).toContain('Bengaluru');
  });
});
