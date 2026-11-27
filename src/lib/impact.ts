import {
  ActionItem,
  UserProfile,
  SimulationScenario,
  SimulationResult,
  SimulationComparison,
  CommuteMode,
  CookingFuel,
} from '@/types';

/**
 * Calculates estimated daily and weekly cumulative PM2.5 avoided and CO2 emissions prevented
 */
export function calculateImpactMetrics(actions: ActionItem[]) {
  const completed = actions.filter((a) => a.completed);

  const totalPmAvoidedUg = completed.reduce((sum, item) => sum + item.impactUgM3, 0);
  const totalCo2SavedKg = completed.reduce((sum, item) => sum + item.co2SavedKg, 0);

  const weeklyPmAvoidedUg = Math.round(totalPmAvoidedUg * 7);
  const weeklyCo2SavedKg = Number((totalCo2SavedKg * 7).toFixed(1));

  return {
    completedCount: completed.length,
    totalCount: actions.length,
    totalPmAvoidedUg: Math.round(totalPmAvoidedUg),
    totalCo2SavedKg: Number(totalCo2SavedKg.toFixed(2)),
    weeklyPmAvoidedUg,
    weeklyCo2SavedKg,
    equivalentCigarettesAvoided: Number((totalPmAvoidedUg / 22).toFixed(1)),
    carKmEquivalentSaved: Number((totalCo2SavedKg / 0.16).toFixed(1)),
  };
}

/**
 * Generate evidence-based default action items scaled directly to live ambient PM2.5
 */
export function generateDefaultActions(
  profile: UserProfile | null,
  currentPm25: number
): ActionItem[] {
  const pmLevel = Math.max(currentPm25, 1);

  const actions: ActionItem[] = [
    {
      id: 'wear-n95-commute',
      title: 'Wear Certified N95/N99 Mask During Commute',
      category: 'protection',
      description: 'Fit-tested N95 or N99 respirator with no exhalation valve leakage on road transit.',
      why: 'Roadside vehicle exhaust contains ultra-fine particles (PM0.1 to PM2.5) that penetrate directly into lung alveoli.',
      impactUgM3: Math.round(pmLevel * 0.95 * 0.8),
      co2SavedKg: 0,
      protects: 'Commuter respiratory system',
      completed: false,
    },
    {
      id: 'wet-mop-surfaces',
      title: 'Wet-Mop Floors (Strictly No Dry Sweeping)',
      category: 'indoor',
      description: 'Use a damp microfiber mop to capture settled particulate matter without kicking it into the air.',
      why: 'Dry brooms and traditional jhadu re-suspend settled fine dust into breathing zones for up to 4 hours.',
      impactUgM3: Math.round(pmLevel * 0.35),
      co2SavedKg: 0,
      protects: 'Kids playing near floor, crawling infants',
      completed: false,
    },
    {
      id: 'no-incense-mosquito-coils',
      title: 'Zero Agarbatti (Incense) & Mosquito Coils Indoors',
      category: 'indoor',
      description: 'Replace indoor smoke sources with electric liquid vaporizers and essential oil diffusers if needed.',
      why: 'One burning mosquito coil emits PM2.5 mass equivalent to 75 to 100 cigarettes in a closed room.',
      impactUgM3: Math.round(pmLevel * 1.4),
      co2SavedKg: 0.1,
      protects: 'Asthma patients, infants, and sleeping quarters',
      completed: false,
    },
  ];

  if (!profile?.ownsAirPurifier) {
    actions.push({
      id: 'diy-box-fan-purifier',
      title: 'Run DIY Box Fan + MERV-13 Air Filter Overnight',
      category: 'indoor',
      description: 'Tape a ₹700 MERV-13 filter to a standard ₹1,200 box fan to achieve CADR >250 m³/h.',
      why: 'Reduces bedroom PM2.5 by ~50–70% overnight while keeping costs 85% lower than commercial purifiers.',
      impactUgM3: Math.round(15 * 0.55 * pmLevel * 0.43),
      co2SavedKg: 0,
      protects: 'Entire household during 8-hour sleep',
      completed: false,
    });
  }

  if (profile?.commute.mode === 'car_cab' || profile?.commute.mode === 'two_wheeler') {
    const dist = profile.commute.distanceKm || 10;
    const co2Factor = profile.commute.mode === 'car_cab' ? 0.16 : 0.05;
    actions.push({
      id: 'transit-swap-commute',
      title: 'Switch One-Way/Round-Trip Commute to Metro or Carpool',
      category: 'commute',
      description: 'Use enclosed electric transit instead of open two-wheeler or solo fossil-fuel driving.',
      why: 'Direct roadside PM2.5 concentrations are 2x to 4x higher than ambient station readings.',
      impactUgM3: Math.round(pmLevel * 0.65),
      co2SavedKg: Number((dist * 2 * co2Factor * 0.7).toFixed(2)),
      protects: 'Commuter & neighborhood air shed',
      completed: false,
    });
  }

  if (profile?.cookingFuel === 'lpg' || profile?.cookingFuel === 'chulha_biomass_kerosene') {
    actions.push({
      id: 'clean-cooking-swap',
      title: 'Shift Morning/Evening Boiling & Tea to Electric Induction',
      category: 'cooking_heating',
      description: 'Use an induction stove or electric kettle with kitchen exhaust fan running.',
      why: 'Eliminates indoor NO2 spikes and fine soot accumulation inside poorly ventilated winter kitchens.',
      impactUgM3: Math.round(pmLevel * 0.4),
      co2SavedKg: 0.9,
      protects: 'Family chef, elderly, and infants nearby',
      completed: false,
    });
  }

  if (profile?.heatingMethod === 'angithi_wood_coal') {
    actions.push({
      id: 'stop-angithi-burning',
      title: 'Replace Coal/Wood Angithi with Sealed Hot Water Bottles / Electric Blanket',
      category: 'cooking_heating',
      description: 'Never burn charcoal, wood, or waste for indoor warmth; use concentrated warm bedding.',
      why: 'Angithis trap lethal levels of carbon monoxide and toxic carbon black in poorly ventilated winter rooms.',
      impactUgM3: Math.round(Math.max(pmLevel * 2, 120)),
      co2SavedKg: 2.5,
      protects: 'Whole household from CO poisoning and acute bronchitis',
      completed: false,
    });
  }

  return actions;
}

const COMMUTE_PM_FACTORS: Record<CommuteMode, number> = {
  two_wheeler: 1.25,
  walk_cycle: 1.4,
  car_cab: 0.8,
  bus: 0.7,
  metro_train: 0.3,
  wfh: 0.25,
};

const COMMUTE_CO2_FACTORS_KG: Record<CommuteMode, number> = {
  car_cab: 0.16,
  two_wheeler: 0.05,
  bus: 0.035,
  metro_train: 0.018,
  walk_cycle: 0,
  wfh: 0,
};

const COOKING_PM_SPIKE_UG: Record<CookingFuel, number> = {
  chulha_biomass_kerosene: 95,
  lpg: 10,
  piped_gas: 6,
  induction_electric: 0,
};

const COOKING_CO2_KG_DAY: Record<CookingFuel, number> = {
  chulha_biomass_kerosene: 3.2,
  lpg: 1.1,
  piped_gas: 0.8,
  induction_electric: 0.2,
};

/**
 * Calculates personal daily inhaled PM2.5 mass (µg) and CO2 footprint (kg):
 * exposure = breathing_rate (m³/hr) × hours × concentration (µg/m³) per micro-environment
 */
export function calculateDailyExposure(
  scenario: SimulationScenario,
  ambientPm25: number
): SimulationResult {
  const ambient = Math.max(ambientPm25, 1);

  // 1. Commute Micro-Environment (breathing rate ~0.75 m³/hr)
  const isWfh = scenario.commuteMode === 'wfh';
  const commuteHours = isWfh ? 0 : Math.min(Math.max(scenario.distanceKm / 20, 0.4), 2.5);
  const commuteConc = ambient * COMMUTE_PM_FACTORS[scenario.commuteMode];
  const maskFactor = scenario.hasN95Commute && !isWfh ? 0.05 : 1.0;
  const commuteUg = Math.round(commuteHours * 0.75 * commuteConc * maskFactor);

  const roundTripKm = isWfh ? 0 : scenario.distanceKm * 2;
  const commuteCo2Kg = Number(
    (roundTripKm * COMMUTE_CO2_FACTORS_KG[scenario.commuteMode]).toFixed(2)
  );

  // 2. Outdoor Exposure (1.5 hrs/day, breathing rate ~0.8 m³/hr)
  const outdoorHours = 1.5;
  const outdoorUg = Math.round(outdoorHours * 0.8 * ambient);

  // 3. Indoor Micro-Environments (remaining hours split between home & work/school, ~0.55 m³/hr)
  const remainingHours = Math.max(18, 24 - commuteHours - outdoorHours);
  const homeHours = 15;
  const workHours = Math.max(0, remainingHours - homeHours);

  const homeInfiltration = scenario.hasDiyBoxFan ? 0.22 : 0.65;
  const dustResuspension = scenario.hasWetMopping ? 0 : ambient * 0.18;
  const cookingSpike = COOKING_PM_SPIKE_UG[scenario.cookingFuel];
  const homeConc = ambient * homeInfiltration + dustResuspension + cookingSpike;
  const homeUg = Math.round(homeHours * 0.55 * homeConc);

  const workConc = ambient * 0.5;
  const workUg = Math.round(workHours * 0.55 * workConc) + outdoorUg;

  const cookingCo2Kg = COOKING_CO2_KG_DAY[scenario.cookingFuel];

  const totalPm25IntakeUg = commuteUg + homeUg + workUg;
  const totalCo2Kg = Number((commuteCo2Kg + cookingCo2Kg).toFixed(2));

  return {
    dailyPm25IntakeUg: totalPm25IntakeUg,
    dailyCo2Kg: totalCo2Kg,
    breakdown: {
      commuteUg,
      homeUg,
      workUg,
      commuteCo2Kg,
      cookingCo2Kg,
    },
  };
}

/**
 * Compare current habits vs. what-if simulated choices
 */
export function simulateWhatIfComparison(
  profile: UserProfile | null,
  scenario: SimulationScenario,
  ambientPm25: number
): SimulationComparison {
  const baselineScenario: SimulationScenario = {
    commuteMode: profile?.commute.mode || 'two_wheeler',
    distanceKm: profile?.commute.distanceKm ?? 12,
    hasN95Commute: false,
    cookingFuel: profile?.cookingFuel || 'lpg',
    hasDiyBoxFan: profile?.ownsAirPurifier ?? false,
    hasWetMopping: false,
  };

  const baseline = calculateDailyExposure(baselineScenario, ambientPm25);
  const simulated = calculateDailyExposure(scenario, ambientPm25);

  const diffPm25Ug = Math.max(0, baseline.dailyPm25IntakeUg - simulated.dailyPm25IntakeUg);
  const percentPmReduction =
    baseline.dailyPm25IntakeUg > 0
      ? Math.round((diffPm25Ug / baseline.dailyPm25IntakeUg) * 100)
      : 0;

  const diffCo2Kg = Number(
    Math.max(0, baseline.dailyCo2Kg - simulated.dailyCo2Kg).toFixed(2)
  );
  const percentCo2Reduction =
    baseline.dailyCo2Kg > 0 ? Math.round((diffCo2Kg / baseline.dailyCo2Kg) * 100) : 0;

  return {
    baseline,
    simulated,
    diffPm25Ug,
    percentPmReduction,
    diffCo2Kg,
    percentCo2Reduction,
    cigarettesAvoided: Number((diffPm25Ug / 22).toFixed(1)),
  };
}
