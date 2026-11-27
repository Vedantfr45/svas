import { z } from 'zod';

export const UserProfileSchema = z.object({
  city: z.string().min(1, 'City name is required'),
  coordinates: z.object({
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
  }),
  household: z.object({
    hasKids: z.boolean(),
    hasElderly: z.boolean(),
    hasAsthmaOrHeart: z.boolean(),
    isPregnant: z.boolean(),
    count: z.number().int().min(1).max(50),
  }),
  commute: z.object({
    mode: z.enum(['metro_train', 'bus', 'car_cab', 'two_wheeler', 'walk_cycle', 'wfh']),
    distanceKm: z.number().min(0).max(500),
  }),
  cookingFuel: z.enum(['lpg', 'piped_gas', 'induction_electric', 'chulha_biomass_kerosene']),
  heatingMethod: z.enum(['none', 'electric_blower_radiator', 'angithi_wood_coal', 'ac_heat']),
  homeType: z.enum(['apartment_highrise', 'apartment_lowrise', 'independent_house', 'informal_settlement']),
  ownsAirPurifier: z.boolean(),
  monthlyBudgetInr: z.number().min(0),
  preferredLanguage: z.enum(['en', 'hi', 'mr']),
});

export const CurrentAirDataSchema = z.object({
  time: z.string(),
  pm2_5: z.number(),
  pm10: z.number(),
  nitrogen_dioxide: z.number().optional().default(0),
  ozone: z.number().optional().default(0),
  us_aqi: z.number(),
  us_category: z
    .enum([
      'Good',
      'Moderate',
      'Unhealthy for Sensitive Groups',
      'Unhealthy',
      'Very Unhealthy',
      'Hazardous',
    ])
    .optional()
    .default('Unhealthy'),
  cpcb_naqi: z.number(),
  cpcb_category: z.enum(['Good', 'Satisfactory', 'Moderate', 'Poor', 'Very Poor', 'Severe']),
});

export const HourlyAirPointSchema = z.object({
  time: z.string(),
  pm2_5: z.number(),
  pm10: z.number(),
  nitrogen_dioxide: z.number().optional().default(0),
  ozone: z.number().optional().default(0),
  us_aqi: z.number(),
  cpcb_naqi: z.number(),
  cpcb_category: z.enum(['Good', 'Satisfactory', 'Moderate', 'Poor', 'Very Poor', 'Severe']),
});

export const PlanApiRequestSchema = z.object({
  profile: UserProfileSchema,
  current: CurrentAirDataSchema.optional(),
  hourly: z.array(HourlyAirPointSchema).min(1, 'At least 1 hourly data point is required'),
});

export const ChatMessageSchema = z.object({
  id: z.string(),
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(2000),
  timestamp: z.string().optional(),
});

export const ChatApiRequestSchema = z.object({
  message: z.string().min(1, 'Message cannot be empty').max(2000),
  history: z.array(ChatMessageSchema).max(20).optional().default([]),
  profile: UserProfileSchema.optional(),
  current: CurrentAirDataSchema.optional(),
});

export type ValidatedProfile = z.infer<typeof UserProfileSchema>;
export type ValidatedPlanRequest = z.infer<typeof PlanApiRequestSchema>;
export type ValidatedChatRequest = z.infer<typeof ChatApiRequestSchema>;
