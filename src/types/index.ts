export type Language = 'en' | 'hi' | 'mr';

export type CommuteMode =
  | 'metro_train'
  | 'bus'
  | 'car_cab'
  | 'two_wheeler'
  | 'walk_cycle'
  | 'wfh';

export type CookingFuel =
  | 'lpg'
  | 'piped_gas'
  | 'induction_electric'
  | 'chulha_biomass_kerosene';

export type HeatingMethod =
  | 'none'
  | 'electric_blower_radiator'
  | 'angithi_wood_coal'
  | 'ac_heat';

export type HomeType =
  | 'apartment_highrise'
  | 'apartment_lowrise'
  | 'independent_house'
  | 'informal_settlement';

export interface UserProfile {
  city: string;
  coordinates: {
    lat: number;
    lon: number;
  };
  household: {
    hasKids: boolean;
    hasElderly: boolean;
    hasAsthmaOrHeart: boolean;
    isPregnant: boolean;
    count: number;
  };
  commute: {
    mode: CommuteMode;
    distanceKm: number;
  };
  cookingFuel: CookingFuel;
  heatingMethod: HeatingMethod;
  homeType: HomeType;
  ownsAirPurifier: boolean;
  monthlyBudgetInr: number;
  preferredLanguage: Language;
}

export type CpcbCategory =
  | 'Good'
  | 'Satisfactory'
  | 'Moderate'
  | 'Poor'
  | 'Very Poor'
  | 'Severe';

export type UsAqiCategory =
  | 'Good'
  | 'Moderate'
  | 'Unhealthy for Sensitive Groups'
  | 'Unhealthy'
  | 'Very Unhealthy'
  | 'Hazardous';

export interface CurrentAirData {
  time: string;
  pm2_5: number;
  pm10: number;
  nitrogen_dioxide: number;
  ozone: number;
  us_aqi: number;
  us_category: UsAqiCategory;
  cpcb_naqi: number;
  cpcb_category: CpcbCategory;
}

export interface HourlyAirPoint {
  time: string;
  pm2_5: number;
  pm10: number;
  nitrogen_dioxide: number;
  ozone: number;
  us_aqi: number;
  cpcb_naqi: number;
  cpcb_category: CpcbCategory;
}

export interface AirForecastData {
  current: CurrentAirData;
  hourly: HourlyAirPoint[];
  city: string;
}

export interface PlanItem {
  title?: string;
  timeRange?: string;
  action?: string;
  why: string;
  impact: string;
  protects: string;
  effort: string;
  cost: string;
}

export interface PlanResponse {
  routine: PlanItem[];
  indoorHacks: PlanItem[];
  swaps: PlanItem[];
  householdHealthSummary: string;
  generatedBy: 'gemini' | 'rule-based';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

export interface ActionItem {
  id: string;
  title: string;
  category: 'indoor' | 'commute' | 'cooking_heating' | 'protection';
  description: string;
  why: string;
  impactUgM3: number;
  co2SavedKg: number;
  protects: string;
  completed: boolean;
  dateCompleted?: string;
}

export interface SimulationScenario {
  commuteMode: CommuteMode;
  distanceKm: number;
  hasN95Commute: boolean;
  cookingFuel: CookingFuel;
  hasDiyBoxFan: boolean;
  hasWetMopping: boolean;
}

export interface ExposureBreakdown {
  commuteUg: number;
  homeUg: number;
  workUg: number;
  commuteCo2Kg: number;
  cookingCo2Kg: number;
}

export interface SimulationResult {
  dailyPm25IntakeUg: number;
  dailyCo2Kg: number;
  breakdown: ExposureBreakdown;
}

export interface SimulationComparison {
  baseline: SimulationResult;
  simulated: SimulationResult;
  diffPm25Ug: number;
  percentPmReduction: number;
  diffCo2Kg: number;
  percentCo2Reduction: number;
  cigarettesAvoided: number;
}
