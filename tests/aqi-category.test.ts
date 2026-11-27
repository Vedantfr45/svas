import { describe, it, expect } from 'vitest';
import {
  calculateCpcbNaqi,
  getCpcbCategory,
  getUsAqiCategory,
  getAqiAtmosphereTheme,
  getHouseholdHealthAdvisory,
} from '../src/lib/aqi';
import { UserProfile, CurrentAirData } from '../src/types';

describe('India CPCB NAQI Calculation & Breakpoints', () => {
  it('calculates Good NAQI (0-50) for low PM2.5 and PM10', () => {
    // PM2.5 = 15 (breakpoint 0-30 -> 0-50)
    // PM10 = 25 (breakpoint 0-50 -> 0-50)
    const result = calculateCpcbNaqi(15, 25);
    expect(result.naqi).toBe(25);
    expect(result.category).toBe('Good');
  });

  it('calculates Satisfactory NAQI (51-100)', () => {
    // PM2.5 = 45 (breakpoint 31-60 -> 51-100)
    // 51 + ((100-51)/(60-31)) * (45-31) = 51 + (49/29) * 14 = 51 + 23.65 = 75
    const result = calculateCpcbNaqi(45, 60);
    expect(result.naqi).toBeGreaterThanOrEqual(51);
    expect(result.naqi).toBeLessThanOrEqual(100);
    expect(result.category).toBe('Satisfactory');
  });

  it('calculates Moderate NAQI (101-200)', () => {
    // PM2.5 = 75 (breakpoint 61-90 -> 101-200)
    const result = calculateCpcbNaqi(75, 120);
    expect(result.naqi).toBeGreaterThanOrEqual(101);
    expect(result.naqi).toBeLessThanOrEqual(200);
    expect(result.category).toBe('Moderate');
  });

  it('calculates Poor NAQI (201-300)', () => {
    // PM2.5 = 105 (breakpoint 91-120 -> 201-300)
    const result = calculateCpcbNaqi(105, 260);
    expect(result.naqi).toBeGreaterThanOrEqual(201);
    expect(result.naqi).toBeLessThanOrEqual(300);
    expect(result.category).toBe('Poor');
  });

  it('calculates Very Poor NAQI (301-400)', () => {
    // PM2.5 = 180 (breakpoint 121-250 -> 301-400)
    const result = calculateCpcbNaqi(180, 360);
    expect(result.naqi).toBeGreaterThanOrEqual(301);
    expect(result.naqi).toBeLessThanOrEqual(400);
    expect(result.category).toBe('Very Poor');
  });

  it('calculates Severe NAQI (>400) for hazardous winter smog spikes', () => {
    // PM2.5 = 320, PM10 = 480
    const result = calculateCpcbNaqi(320, 480);
    expect(result.naqi).toBeGreaterThanOrEqual(401);
    expect(result.category).toBe('Severe');
  });

  it('uses the maximum sub-index between PM2.5 and PM10', () => {
    // If PM2.5 is low (20 -> Good) but PM10 is high (380 -> Very Poor)
    const result = calculateCpcbNaqi(20, 380);
    expect(result.category).toBe('Very Poor');
    expect(result.naqi).toBeGreaterThan(300);
  });
});

describe('US AQI Categorization', () => {
  it('correctly maps standard EPA thresholds', () => {
    expect(getUsAqiCategory(25)).toBe('Good');
    expect(getUsAqiCategory(75)).toBe('Moderate');
    expect(getUsAqiCategory(120)).toBe('Unhealthy for Sensitive Groups');
    expect(getUsAqiCategory(175)).toBe('Unhealthy');
    expect(getUsAqiCategory(250)).toBe('Very Unhealthy');
    expect(getUsAqiCategory(420)).toBe('Hazardous');
  });
});

describe('Atmospheric Theme Generator', () => {
  it('returns emerald theme for good air quality', () => {
    const theme = getAqiAtmosphereTheme(30, 25);
    expect(theme.name).toBe('good');
    expect(theme.accentHex).toBe('#10b981');
  });

  it('returns severe theme for severe winter smog', () => {
    const theme = getAqiAtmosphereTheme(450, 420);
    expect(theme.name).toBe('severe');
    expect(theme.accentHex).toBe('#b91c1c');
    expect(theme.fogOpacity).toBeGreaterThanOrEqual(0.9);
  });
});

describe('Household Health Advisory Logic', () => {
  const dummyProfile: UserProfile = {
    city: 'New Delhi',
    coordinates: { lat: 28.6139, lon: 77.209 },
    household: {
      hasKids: true,
      hasElderly: true,
      hasAsthmaOrHeart: true,
      isPregnant: false,
      count: 4,
    },
    commute: { mode: 'two_wheeler', distanceKm: 15 },
    cookingFuel: 'lpg',
    heatingMethod: 'electric_blower_radiator',
    homeType: 'apartment_highrise',
    ownsAirPurifier: false,
    monthlyBudgetInr: 2000,
    preferredLanguage: 'en',
  };

  const dummyCurrentAir: CurrentAirData = {
    time: '2026-11-21T08:00:00Z',
    pm2_5: 280,
    pm10: 420,
    nitrogen_dioxide: 55,
    ozone: 15,
    us_aqi: 360,
    us_category: 'Hazardous',
    cpcb_naqi: 425,
    cpcb_category: 'Severe',
  };

  it('generates urgent emergency warning highlighting specific vulnerable members', () => {
    const advisory = getHouseholdHealthAdvisory(dummyProfile, dummyCurrentAir);
    expect(advisory.headline).toContain('Severe Smog');
    expect(advisory.vulnerabilityWarning).toBeDefined();
    expect(advisory.vulnerabilityWarning).toContain('children');
    expect(advisory.vulnerabilityWarning).toContain('asthma');
    expect(advisory.safeVentilationTip).toContain('inversion');
  });
});
