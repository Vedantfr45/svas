import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockGenerateGeminiPlan = vi.fn();
const mockGenerateGeminiChat = vi.fn();

vi.mock('@/lib/gemini', () => ({
  generateGeminiPlan: (...args: unknown[]) => mockGenerateGeminiPlan(...args),
  generateGeminiChat: (...args: unknown[]) => mockGenerateGeminiChat(...args),
}));

import { POST as planPost } from '../src/app/api/plan/route';
import { POST as chatPost } from '../src/app/api/chat/route';

const sampleProfile = {
  city: 'Delhi',
  coordinates: { lat: 28.6139, lon: 77.209 },
  household: {
    hasKids: true,
    hasElderly: false,
    hasAsthmaOrHeart: false,
    isPregnant: false,
    count: 3,
  },
  commute: { mode: 'two_wheeler' as const, distanceKm: 12 },
  cookingFuel: 'lpg' as const,
  heatingMethod: 'none' as const,
  homeType: 'apartment_highrise' as const,
  ownsAirPurifier: false,
  monthlyBudgetInr: 2500,
  preferredLanguage: 'en' as const,
};

const sampleHourly = [
  {
    time: '2026-11-28T17:00',
    pm2_5: 185,
    pm10: 210,
    nitrogen_dioxide: 60,
    ozone: 30,
    us_aqi: 235,
    cpcb_naqi: 350,
    cpcb_category: 'Very Poor' as const,
  },
];

describe('/api/plan and /api/chat route handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('POST /api/plan returns Gemini plan on success', async () => {
    mockGenerateGeminiPlan.mockResolvedValueOnce({
      routine: [
        {
          timeRange: '17:00 - 20:00',
          action: 'Stay indoors',
          why: 'High PM2.5',
          impact: '-40% intake',
          protects: 'Kids',
          effort: 'Low',
          cost: 'Free',
        },
      ],
      indoorHacks: [],
      swaps: [],
      householdHealthSummary: 'Keep windows closed.',
      generatedBy: 'gemini',
    });

    const req = new NextRequest('http://localhost:3000/api/plan', {
      method: 'POST',
      body: JSON.stringify({ profile: sampleProfile, hourly: sampleHourly }),
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.1' },
    });

    const res = await planPost(req);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.generatedBy).toBe('gemini');
    expect(body.householdHealthSummary).toBe('Keep windows closed.');
  });

  it('POST /api/plan returns 400 uniform error on invalid payload', async () => {
    const req = new NextRequest('http://localhost:3000/api/plan', {
      method: 'POST',
      body: JSON.stringify({ profile: sampleProfile, hourly: [] }),
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.2' },
    });

    const res = await planPost(req);
    const body = await res.json();
    expect(res.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/plan falls back to rule-based plan when Gemini throws', async () => {
    mockGenerateGeminiPlan.mockRejectedValueOnce(new Error('Gemini unavailable'));

    const req = new NextRequest('http://localhost:3000/api/plan', {
      method: 'POST',
      body: JSON.stringify({ profile: sampleProfile, hourly: sampleHourly }),
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.3' },
    });

    const res = await planPost(req);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.generatedBy).toBe('rule-based');
    expect(body.routine.length).toBeGreaterThan(0);
  });

  it('POST /api/chat returns Gemini reply on success', async () => {
    mockGenerateGeminiChat.mockResolvedValueOnce('Wear an **N95 mask** outdoors.');

    const req = new NextRequest('http://localhost:3000/api/chat', {
      method: 'POST',
      body: JSON.stringify({
        message: 'Should I wear a mask?',
        history: [],
        profile: sampleProfile,
      }),
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.4' },
    });

    const res = await chatPost(req);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.reply).toBe('Wear an **N95 mask** outdoors.');
  });

  it('POST /api/chat returns 400 uniform error on empty message', async () => {
    const req = new NextRequest('http://localhost:3000/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message: '', history: [] }),
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.5' },
    });

    const res = await chatPost(req);
    const body = await res.json();
    expect(res.status).toBe(400);
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/chat returns offline fallback reply when Gemini throws', async () => {
    mockGenerateGeminiChat.mockRejectedValueOnce(new Error('Model timeout'));

    const req = new NextRequest('http://localhost:3000/api/chat', {
      method: 'POST',
      body: JSON.stringify({
        message: 'Can I jog outside today?',
        history: [],
        profile: sampleProfile,
        current: {
          time: '2026-11-28T17:00',
          pm2_5: 190,
          pm10: 220,
          nitrogen_dioxide: 50,
          ozone: 25,
          us_aqi: 240,
          us_category: 'Very Unhealthy',
          cpcb_naqi: 355,
          cpcb_category: 'Very Poor',
        },
      }),
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.6' },
    });

    const res = await chatPost(req);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.reply).toContain('Very Poor');
  });
});
