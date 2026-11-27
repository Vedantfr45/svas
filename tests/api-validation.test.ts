import { describe, it, expect } from 'vitest';
import {
  UserProfileSchema,
  PlanApiRequestSchema,
  ChatApiRequestSchema,
} from '../src/lib/schemas';

describe('Zod API Input Validation', () => {
  const validProfile = {
    city: 'Delhi',
    coordinates: { lat: 28.6139, lon: 77.209 },
    household: {
      hasKids: true,
      hasElderly: true,
      hasAsthmaOrHeart: false,
      isPregnant: false,
      count: 4,
    },
    commute: {
      mode: 'two_wheeler' as const,
      distanceKm: 15,
    },
    cookingFuel: 'lpg' as const,
    heatingMethod: 'electric_blower_radiator' as const,
    homeType: 'apartment_highrise' as const,
    ownsAirPurifier: false,
    monthlyBudgetInr: 3000,
    preferredLanguage: 'en' as const,
  };

  it('validates a complete and legitimate user profile', () => {
    const parsed = UserProfileSchema.safeParse(validProfile);
    expect(parsed.success).toBe(true);
  });

  it('rejects profiles with invalid coordinates or empty city', () => {
    const invalidProfile = {
      ...validProfile,
      city: '',
      coordinates: { lat: 95, lon: 77.2 }, // Lat > 90 is invalid
    };
    const parsed = UserProfileSchema.safeParse(invalidProfile);
    expect(parsed.success).toBe(false);
  });

  it('validates /api/plan payload with valid hourly data points', () => {
    const validPlanPayload = {
      profile: validProfile,
      hourly: [
        {
          time: '2026-11-21T00:00:00Z',
          pm2_5: 210,
          pm10: 340,
          us_aqi: 260,
          cpcb_naqi: 370,
          cpcb_category: 'Very Poor' as const,
        },
      ],
    };
    const parsed = PlanApiRequestSchema.safeParse(validPlanPayload);
    expect(parsed.success).toBe(true);
  });

  it('rejects /api/plan payload when hourly points are empty', () => {
    const emptyPayload = {
      profile: validProfile,
      hourly: [],
    };
    const parsed = PlanApiRequestSchema.safeParse(emptyPayload);
    expect(parsed.success).toBe(false);
  });

  it('validates /api/chat payload and rejects empty message', () => {
    const validChat = {
      message: 'Can I exercise in Delhi today morning?',
      history: [],
      profile: validProfile,
    };
    expect(ChatApiRequestSchema.safeParse(validChat).success).toBe(true);

    const emptyChat = {
      message: '',
      history: [],
    };
    expect(ChatApiRequestSchema.safeParse(emptyChat).success).toBe(false);
  });
});
