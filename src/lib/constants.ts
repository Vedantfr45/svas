import { CommuteMode, CookingFuel, CpcbCategory } from '@/types';

/** Default fallback city and coordinates (New Delhi, India). */
export const DEFAULT_CITY = 'Delhi';
export const DEFAULT_COORDINATES = {
  lat: 28.6139,
  lon: 77.209,
} as const;

/** LocalStorage keys for SVAS persistence and legacy migration. */
export const STORAGE_KEYS = {
  profile: 'svas_user_profile_v1',
  actions: 'svas_impact_actions_v1',
  planCache: 'svas_plan_cache_v3',
  legacyProfile: 'haze_user_profile_v1',
  legacyActions: 'haze_impact_actions_v1',
  legacyPlanV1: 'haze_plan_cache_v1',
  legacyPlanV2: 'haze_plan_cache_v2',
} as const;

/** Maximum lifetime of a cached Gemini plan entry (6 hours). */
export const MAX_PLAN_CACHE_AGE_MS = 6 * 60 * 60 * 1000;

/** Primary and fallback Gemini Flash model identifiers. */
export const GEMINI_PRIMARY_MODEL = process.env.GEMINI_MODEL || 'gemini-3-flash-preview';
export const GEMINI_CANDIDATE_MODELS: readonly string[] = [
  GEMINI_PRIMARY_MODEL,
  'gemini-3.1-flash-lite',
  'gemini-3.8-flash',
].filter((v, i, a) => a.indexOf(v) === i);

/** Per-model timeout budgets (ms) for plan generation. */
export const PLAN_MODEL_BUDGETS_MS: Readonly<Record<string, number>> = {
  'gemini-3-flash-preview': 14_000,
  'gemini-3.1-flash-lite': 9_000,
  'gemini-3.8-flash': 8_000,
};

/** Per-model timeout budgets (ms) for chat replies. */
export const CHAT_MODEL_BUDGETS_MS: Readonly<Record<string, number>> = {
  'gemini-3-flash-preview': 10_000,
  'gemini-3.1-flash-lite': 8_000,
  'gemini-3.8-flash': 7_000,
};

/** Route-level hard timeouts (ms). */
export const PLAN_ROUTE_TIMEOUT_MS = 25_000;
export const CHAT_ROUTE_TIMEOUT_MS = 25_000;

/** Rate-limit thresholds for API routes. */
export const RATE_LIMITS = {
  plan: { maxRequests: 15, windowMs: 60_000 },
  chat: { maxRequests: 25, windowMs: 60_000 },
  defaultWindowMs: 60_000,
  cleanupIntervalMs: 5 * 60_000,
} as const;

/** Breakpoint descriptor for CPCB National Air Quality Index interpolation. */
export interface CpcbBreakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
  category: CpcbCategory;
}

/** CPCB PM2.5 breakpoints (µg/m³ to NAQI). */
export const PM25_BREAKPOINTS: readonly CpcbBreakpoint[] = [
  { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50, category: 'Good' },
  { cLow: 31, cHigh: 60, iLow: 51, iHigh: 100, category: 'Satisfactory' },
  { cLow: 61, cHigh: 90, iLow: 101, iHigh: 200, category: 'Moderate' },
  { cLow: 91, cHigh: 120, iLow: 201, iHigh: 300, category: 'Poor' },
  { cLow: 121, cHigh: 250, iLow: 301, iHigh: 400, category: 'Very Poor' },
  { cLow: 251, cHigh: 380, iLow: 401, iHigh: 500, category: 'Severe' },
];

/** CPCB PM10 breakpoints (µg/m³ to NAQI). */
export const PM10_BREAKPOINTS: readonly CpcbBreakpoint[] = [
  { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50, category: 'Good' },
  { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100, category: 'Satisfactory' },
  { cLow: 101, cHigh: 250, iLow: 101, iHigh: 200, category: 'Moderate' },
  { cLow: 251, cHigh: 350, iLow: 201, iHigh: 300, category: 'Poor' },
  { cLow: 351, cHigh: 430, iLow: 301, iHigh: 400, category: 'Very Poor' },
  { cLow: 431, cHigh: 550, iLow: 401, iHigh: 500, category: 'Severe' },
];

export const CPCB_NAQI_CAP = 600;

/** Physical exposure & emission factors for micro-environment modeling. */
export const COMMUTE_PM_FACTORS: Readonly<Record<CommuteMode, number>> = {
  two_wheeler: 1.25,
  walk_cycle: 1.4,
  car_cab: 0.8,
  bus: 0.7,
  metro_train: 0.3,
  wfh: 0.25,
};

export const COMMUTE_CO2_FACTORS_KG: Readonly<Record<CommuteMode, number>> = {
  car_cab: 0.16,
  two_wheeler: 0.05,
  bus: 0.035,
  metro_train: 0.018,
  walk_cycle: 0,
  wfh: 0,
};

export const COOKING_PM_SPIKE_UG: Readonly<Record<CookingFuel, number>> = {
  chulha_biomass_kerosene: 95,
  lpg: 10,
  piped_gas: 6,
  induction_electric: 0,
};

export const COOKING_CO2_KG_DAY: Readonly<Record<CookingFuel, number>> = {
  chulha_biomass_kerosene: 3.2,
  lpg: 1.1,
  piped_gas: 0.8,
  induction_electric: 0.2,
};

export const EXPOSURE_MODEL = {
  commuteBreathingRateM3Hr: 0.75,
  outdoorBreathingRateM3Hr: 0.8,
  indoorBreathingRateM3Hr: 0.55,
  outdoorHoursPerDay: 1.5,
  homeHoursPerDay: 15,
  n95PenetrationFactor: 0.05,
  filteredInfiltrationFactor: 0.22,
  unfilteredInfiltrationFactor: 0.65,
  drySweepingResuspensionFactor: 0.18,
  workInfiltrationFactor: 0.5,
  cigarettePm25EquivalentUg: 22,
  carCo2KgPerKm: 0.16,
} as const;
