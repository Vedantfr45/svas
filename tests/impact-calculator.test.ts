import { describe, it, expect } from 'vitest';
import { calculateImpactMetrics, generateDefaultActions } from '../src/lib/impact';
import { ActionItem, UserProfile } from '../src/types';

describe('Impact Calculation Logic', () => {
  it('correctly tallies PM intake avoided and CO2 emissions saved', () => {
    const mockActions: ActionItem[] = [
      {
        id: '1',
        title: 'N95 Mask',
        category: 'protection',
        description: 'Mask',
        why: 'Why',
        impactUgM3: 200,
        co2SavedKg: 0,
        protects: 'Lungs',
        completed: true,
      },
      {
        id: '2',
        title: 'Metro Commute Swap',
        category: 'commute',
        description: 'Metro',
        why: 'Why',
        impactUgM3: 150,
        co2SavedKg: 2.5,
        protects: 'Direct pulmonary',
        completed: true,
      },
      {
        id: '3',
        title: 'Unchecked Action',
        category: 'indoor',
        description: 'Unchecked',
        why: 'Why',
        impactUgM3: 300,
        co2SavedKg: 1.0,
        protects: 'All',
        completed: false,
      },
    ];

    const metrics = calculateImpactMetrics(mockActions);
    expect(metrics.completedCount).toBe(2);
    expect(metrics.totalCount).toBe(3);
    expect(metrics.totalPmAvoidedUg).toBe(350);
    expect(metrics.totalCo2SavedKg).toBe(2.5);
    expect(metrics.weeklyPmAvoidedUg).toBe(350 * 7);
    expect(metrics.weeklyCo2SavedKg).toBe(17.5);
    expect(metrics.equivalentCigarettesAvoided).toBeGreaterThan(0);
    expect(metrics.carKmEquivalentSaved).toBeGreaterThan(0);
  });

  it('generates tailored default actions according to profile vulnerabilities and fuel', () => {
    const profile: UserProfile = {
      city: 'Delhi',
      coordinates: { lat: 28.6, lon: 77.2 },
      household: {
        hasKids: true,
        hasElderly: false,
        hasAsthmaOrHeart: false,
        isPregnant: false,
        count: 3,
      },
      commute: { mode: 'two_wheeler', distanceKm: 20 },
      cookingFuel: 'lpg',
      heatingMethod: 'angithi_wood_coal',
      homeType: 'independent_house',
      ownsAirPurifier: false,
      monthlyBudgetInr: 1500,
      preferredLanguage: 'en',
    };

    const actions = generateDefaultActions(profile, 300);

    // DIY Box fan should be recommended because ownsAirPurifier is false
    const hasDiyBoxFan = actions.some((a) => a.id === 'diy-box-fan-purifier');
    expect(hasDiyBoxFan).toBe(true);

    // Stop angithi burning should be recommended because heatingMethod is angithi_wood_coal
    const hasAngithiWarning = actions.some((a) => a.id === 'stop-angithi-burning');
    expect(hasAngithiWarning).toBe(true);

    // Commute swap should be recommended
    const hasCommuteSwap = actions.some((a) => a.id === 'transit-swap-commute');
    expect(hasCommuteSwap).toBe(true);
  });

  it('scales avoided PM2.5 savings proportionally with ambient pollution', () => {
    const cleanActions = generateDefaultActions(null, 14);
    const pollutedActions = generateDefaultActions(null, 155);

    const cleanN95 = cleanActions.find((a) => a.id === 'wear-n95-commute')!;
    const pollutedN95 = pollutedActions.find((a) => a.id === 'wear-n95-commute')!;

    expect(cleanN95.impactUgM3).toBeLessThan(20);
    expect(pollutedN95.impactUgM3).toBeGreaterThan(100);
    expect(pollutedN95.impactUgM3).toBeGreaterThan(cleanN95.impactUgM3 * 5);
  });
});
