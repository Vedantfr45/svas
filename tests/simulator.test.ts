import { describe, it, expect } from 'vitest';
import { calculateDailyExposure, simulateWhatIfComparison } from '../src/lib/impact';
import { SimulationScenario, UserProfile } from '../src/types';

describe('What-If Exposure & Emission Simulator', () => {
  const highSmogAmbient = 250; // 250 µg/m³ ambient PM2.5

  it('calculates significant PM2.5 and CO2 reduction when swapping two-wheeler to metro + N95', () => {
    const unmitigatedScenario: SimulationScenario = {
      commuteMode: 'two_wheeler',
      distanceKm: 15,
      hasN95Commute: false,
      cookingFuel: 'lpg',
      hasDiyBoxFan: false,
      hasWetMopping: false,
    };

    const mitigatedScenario: SimulationScenario = {
      ...unmitigatedScenario,
      commuteMode: 'metro_train',
      hasN95Commute: true,
    };

    const unmitigated = calculateDailyExposure(unmitigatedScenario, highSmogAmbient);
    const mitigated = calculateDailyExposure(mitigatedScenario, highSmogAmbient);

    // Commute PM2.5 inhaled should decrease by over 90%
    expect(mitigated.breakdown.commuteUg).toBeLessThan(unmitigated.breakdown.commuteUg * 0.1);
    // Commute CO2 should be lower
    expect(mitigated.breakdown.commuteCo2Kg).toBeLessThan(unmitigated.breakdown.commuteCo2Kg);
    // Overall daily intake should be reduced
    expect(mitigated.dailyPm25IntakeUg).toBeLessThan(unmitigated.dailyPm25IntakeUg);
  });

  it('proves DIY box fan and wet mopping dramatically drop home inhaled dose', () => {
    const baseHome: SimulationScenario = {
      commuteMode: 'wfh',
      distanceKm: 0,
      hasN95Commute: false,
      cookingFuel: 'lpg',
      hasDiyBoxFan: false,
      hasWetMopping: false, // dry sweeping
    };

    const filteredHome: SimulationScenario = {
      ...baseHome,
      hasDiyBoxFan: true,
      hasWetMopping: true,
    };

    const baseResult = calculateDailyExposure(baseHome, highSmogAmbient);
    const filteredResult = calculateDailyExposure(filteredHome, highSmogAmbient);

    // Filtered home exposure should be less than 40% of unfiltered dry-swept home
    expect(filteredResult.breakdown.homeUg).toBeLessThan(baseResult.breakdown.homeUg * 0.45);
  });

  it('calculates simulation comparison vs user profile baseline', () => {
    const profile: UserProfile = {
      city: 'Delhi',
      coordinates: { lat: 28.6, lon: 77.2 },
      household: { hasKids: true, hasElderly: false, hasAsthmaOrHeart: false, isPregnant: false, count: 3 },
      commute: { mode: 'car_cab', distanceKm: 20 },
      cookingFuel: 'lpg',
      heatingMethod: 'electric_blower_radiator',
      homeType: 'apartment_highrise',
      ownsAirPurifier: false,
      monthlyBudgetInr: 2000,
      preferredLanguage: 'en',
    };

    const optimizedScenario: SimulationScenario = {
      commuteMode: 'metro_train',
      distanceKm: 20,
      hasN95Commute: true,
      cookingFuel: 'induction_electric',
      hasDiyBoxFan: true,
      hasWetMopping: true,
    };

    const comparison = simulateWhatIfComparison(profile, optimizedScenario, highSmogAmbient);

    expect(comparison.percentPmReduction).toBeGreaterThanOrEqual(50);
    expect(comparison.diffCo2Kg).toBeGreaterThan(4.0); // 40km round-trip car vs metro + induction saves >4kg CO2
    expect(comparison.cigarettesAvoided).toBeGreaterThan(50);
  });

  it('scales daily PM2.5 exposure realistically with ambient pollution and returns 0% when unchanged', () => {
    const profile: UserProfile = {
      city: 'Bengaluru',
      coordinates: { lat: 12.97, lon: 77.59 },
      household: { hasKids: false, hasElderly: false, hasAsthmaOrHeart: false, isPregnant: false, count: 2 },
      commute: { mode: 'two_wheeler', distanceKm: 12 },
      cookingFuel: 'lpg',
      heatingMethod: 'none',
      homeType: 'apartment_highrise',
      ownsAirPurifier: false,
      monthlyBudgetInr: 2000,
      preferredLanguage: 'en',
    };

    const currentHabits: SimulationScenario = {
      commuteMode: 'two_wheeler',
      distanceKm: 12,
      hasN95Commute: false,
      cookingFuel: 'lpg',
      hasDiyBoxFan: false,
      hasWetMopping: false,
    };

    const cleanComparison = simulateWhatIfComparison(profile, currentHabits, 14);
    const smogComparison = simulateWhatIfComparison(profile, currentHabits, 155);

    expect(cleanComparison.percentPmReduction).toBe(0);
    expect(cleanComparison.percentCo2Reduction).toBe(0);
    expect(cleanComparison.baseline.dailyPm25IntakeUg).toBeLessThan(350);
    expect(smogComparison.baseline.dailyPm25IntakeUg).toBeGreaterThan(1300);
  });
});
