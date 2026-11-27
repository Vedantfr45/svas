import { describe, it, expect } from 'vitest';
import { generateShareAdvisoryText } from '../src/lib/share';
import { CurrentAirData, UserProfile } from '../src/types';

describe('Share Advisory Text Generator', () => {
  const mockCurrent: CurrentAirData = {
    time: '2026-11-23T08:00:00Z',
    pm2_5: 285,
    pm10: 430,
    nitrogen_dioxide: 50,
    ozone: 15,
    us_aqi: 335,
    us_category: 'Hazardous',
    cpcb_naqi: 415,
    cpcb_category: 'Severe',
  };

  const mockProfile: UserProfile = {
    city: 'New Delhi',
    coordinates: { lat: 28.6, lon: 77.2 },
    household: { hasKids: true, hasElderly: true, hasAsthmaOrHeart: false, isPregnant: false, count: 4 },
    commute: { mode: 'two_wheeler', distanceKm: 12 },
    cookingFuel: 'lpg',
    heatingMethod: 'electric_blower_radiator',
    homeType: 'apartment_highrise',
    ownsAirPurifier: false,
    monthlyBudgetInr: 2000,
    preferredLanguage: 'en',
  };

  it('generates English advisory with city, CPCB status, PM2.5 and 3 key actions', () => {
    const text = generateShareAdvisoryText('New Delhi', mockCurrent, mockProfile, 'en');
    expect(text).toContain('New Delhi');
    expect(text).toContain('Severe');
    expect(text).toContain('285 µg/m³');
    expect(text).toContain('N95 on Commute');
    expect(text).toContain('Seal Windows');
    expect(text).toContain('Wet-Mop Only');
    expect(text).toContain('SVAS Air Advisory: New Delhi');
    expect(text).toContain('https://svas.run');
  });

  it('generates Hindi advisory in Devanagari script', () => {
    const text = generateShareAdvisoryText('दिल्ली', mockCurrent, mockProfile, 'hi');
    expect(text).toContain('दिल्ली');
    expect(text).toContain('Severe');
    expect(text).toContain('285 µg/m³');
    expect(text).toContain('N95 मास्क');
    expect(text).toContain('गीला पोछा');
  });

  it('generates Marathi advisory in Marathi language', () => {
    const text = generateShareAdvisoryText('मुंबई', mockCurrent, mockProfile, 'mr');
    expect(text).toContain('मुंबई');
    expect(text).toContain('285 µg/m³');
    expect(text).toContain('N95 मास्क');
    expect(text).toContain('ओला बोळा');
  });
});
