import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'fs';
import path from 'path';
import { generateGeminiPlan, generateGeminiChat } from '../src/lib/gemini';
import { UserProfile, HourlyAirPoint, CurrentAirData } from '../src/types';

// Ensure GEMINI_API_KEY is loaded from .env.local
const envPath = path.resolve(__dirname, '../.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  const match = envContent.match(/GEMINI_API_KEY=(.*)/);
  if (match) {
    process.env.GEMINI_API_KEY = match[1].trim();
  }
}

describe('Live Gemini API Integration', () => {
  let hasNetwork = true;

  beforeAll(async () => {
    try {
      await fetch('https://generativelanguage.googleapis.com', {
        method: 'HEAD',
        signal: AbortSignal.timeout(1500),
      });
      hasNetwork = true;
    } catch {
      hasNetwork = false;
      console.log('Sandbox/offline environment detected: skipping live network tests.');
    }
  });

  const mockProfile: UserProfile = {
    city: 'New Delhi',
    coordinates: { lat: 28.6139, lon: 77.209 },
    household: {
      hasKids: true,
      hasElderly: true,
      hasAsthmaOrHeart: false,
      isPregnant: false,
      count: 4,
    },
    commute: { mode: 'two_wheeler', distanceKm: 12 },
    cookingFuel: 'lpg',
    heatingMethod: 'electric_blower_radiator',
    homeType: 'apartment_highrise',
    ownsAirPurifier: false,
    monthlyBudgetInr: 2500,
    preferredLanguage: 'en',
  };

  const mockCurrent: CurrentAirData = {
    time: '2026-11-22T08:00:00Z',
    pm2_5: 260,
    pm10: 410,
    nitrogen_dioxide: 48,
    ozone: 18,
    us_aqi: 310,
    us_category: 'Hazardous',
    cpcb_naqi: 410,
    cpcb_category: 'Severe',
  };

  const mockHourly: HourlyAirPoint[] = [
    {
      time: '2026-11-22T08:00:00Z',
      pm2_5: 280,
      pm10: 440,
      nitrogen_dioxide: 50,
      ozone: 15,
      us_aqi: 330,
      cpcb_naqi: 420,
      cpcb_category: 'Severe',
    },
    {
      time: '2026-11-22T13:00:00Z',
      pm2_5: 140,
      pm10: 220,
      nitrogen_dioxide: 30,
      ozone: 35,
      us_aqi: 195,
      cpcb_naqi: 315,
      cpcb_category: 'Very Poor',
    },
  ];

  it('generates a structured plan with generatedBy="gemini"', async (ctx) => {
    if (!hasNetwork) {
      ctx.skip();
      return;
    }
    const plan = await generateGeminiPlan(mockProfile, mockHourly, mockCurrent);
    expect(plan.generatedBy).toBe('gemini');
    expect(plan.routine.length).toBeGreaterThan(0);
    expect(plan.indoorHacks.length).toBeGreaterThan(0);
    expect(plan.swaps.length).toBeGreaterThan(0);
    expect(plan.routine[0].why).toBeDefined();
    expect(plan.routine[0].impact).toBeDefined();
    expect(plan.routine[0].protects).toBeDefined();
  }, 30000);

  it('generates a real conversational chat answer', async (ctx) => {
    if (!hasNetwork) {
      ctx.skip();
      return;
    }
    const reply = await generateGeminiChat(
      'Can my 6-year-old play outside in Delhi this morning?',
      [],
      mockProfile,
      mockCurrent
    );
    expect(reply).toBeDefined();
    expect(reply.length).toBeGreaterThan(20);
    expect(reply.toLowerCase()).not.toContain('temporary connection delay');
  }, 25000);
});
