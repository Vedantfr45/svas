import { UserProfile, HourlyAirPoint, PlanResponse, PlanItem, CurrentAirData } from '@/types';
import { analyzeForecastWindows } from './aqi';

/**
 * Deterministic rule-based day plan generator.
 * Used when Gemini API is unavailable, times out, or quota is exhausted.
 */
export function generateRuleBasedPlan(
  profile: UserProfile,
  hourly: HourlyAirPoint[],
  current?: CurrentAirData
): PlanResponse {
  const { bestWindow, worstPeak } = analyzeForecastWindows(hourly);
  const currentPm = current?.pm2_5 ?? (hourly[0]?.pm2_5 || 120);
  const cpcb = current?.cpcb_category || 'Moderate';
  const isClean = cpcb === 'Good' || cpcb === 'Satisfactory';
  const isModerate = cpcb === 'Moderate';

  // Identify vulnerable members
  const vulnerable: string[] = [];
  if (profile.household.hasKids) vulnerable.push('young children');
  if (profile.household.hasElderly) vulnerable.push('elderly parents');
  if (profile.household.hasAsthmaOrHeart) vulnerable.push('asthma / cardiac patients');
  if (profile.household.isPregnant) vulnerable.push('pregnant mothers');

  const protectsVulnerable = vulnerable.length > 0 ? vulnerable.join(', ') : 'all household members';

  // 1. Severity-scaled Time-blocked Routine
  const routine: PlanItem[] = isClean
    ? [
        {
          timeRange: '06:30 - 09:30',
          action: 'Open windows for fresh morning cross-ventilation; outdoor walks and play are safe.',
          why: `Air quality in ${profile.city} is ${cpcb} (${Math.round(currentPm)} µg/m³), so natural airflow refreshes indoor CO2 safely.`,
          impact: 'Lowers indoor CO2 buildup by ~40% without raising indoor PM2.5.',
          protects: protectsVulnerable,
          effort: 'Low',
          cost: 'Free',
        },
        {
          timeRange: '12:30 - 15:30',
          action: 'Enjoy outdoor errands or exercise; keep kitchen exhaust on while cooking.',
          why: 'Daytime dispersion keeps ambient particulates low while cooking remains the main indoor source.',
          impact: 'Prevents indoor NO2 and frying-aerosol spikes by ~60%.',
          protects: 'Whole household respiratory comfort',
          effort: 'Low',
          cost: 'Free',
        },
        {
          timeRange: '17:30 - 20:30',
          action: 'Normal commute; if any forecast hour rises later, close roadside-facing windows.',
          why: 'Evening traffic near busy roads can cause brief localized exhaust pockets.',
          impact: 'Avoids peak roadside exhaust exposure (~25% lower commute intake).',
          protects: protectsVulnerable,
          effort: 'Low',
          cost: 'Free',
        },
        {
          timeRange: '21:30 - 06:00',
          action: 'Keep a window slightly cracked for fresh air; avoid indoor incense or mosquito coils.',
          why: 'On clean nights, indoor combustion sources pose a higher risk than outdoor air.',
          impact: 'Prevents indoor PM2.5 spikes of 100+ µg/m³ from household smoke.',
          protects: protectsVulnerable,
          effort: 'Low',
          cost: 'Free',
        },
      ]
    : isModerate
    ? [
        {
          timeRange: '06:30 - 09:30',
          action: 'Keep roadside windows closed during morning traffic; light outdoor activity only.',
          why: 'Moderate morning particulates (${Math.round(currentPm)} µg/m³) can irritate sensitive airways near busy roads.',
          impact: 'Cuts morning traffic particle exposure by ~35%.',
          protects: protectsVulnerable,
          effort: 'Low',
          cost: 'Free',
        },
        {
          timeRange: '12:30 - 15:30',
          action: `Cross-ventilate home for 20–30 minutes around ${bestWindow ? bestWindow.time : '14:00'}.`,
          why: 'Midday warmth disperses ground-level haze to its lowest point of the day.',
          impact: `Refreshes indoor air during the cleanest window (${bestWindow ? bestWindow.pm2_5 : Math.round(currentPm * 0.7)} µg/m³).`,
          protects: 'Whole household alertness and indoor air freshness',
          effort: 'Low',
          cost: 'Free',
        },
        {
          timeRange: '17:30 - 20:30',
          action: 'Sensitive members skip heavy outdoor cardio; consider an N95 in heavy traffic.',
          why: 'Evening rush hour plus cooling air slows dispersion.',
          impact: 'Reduces commute particulate dose by ~50%.',
          protects: protectsVulnerable,
          effort: 'Low',
          cost: 'Free',
        },
        {
          timeRange: '21:30 - 06:00',
          action: profile.ownsAirPurifier
            ? 'Run air purifier on low/night mode in bedrooms.'
            : 'Close exterior windows overnight and use wet-mopping before bed.',
          why: 'Nighttime cooling slightly concentrates particulates near ground level.',
          impact: 'Keeps sleeping-zone PM2.5 ~30% lower overnight.',
          protects: protectsVulnerable,
          effort: 'Low',
          cost: 'Free',
        },
      ]
    : [
        {
          timeRange: '06:00 - 09:30',
          action: 'Keep all windows tightly sealed; cancel morning outdoor runs or walks.',
          why: 'Severe overnight surface temperature inversion traps toxic tailpipe emissions and dust right at breathing height.',
          impact: `Avoids inhaling peak ground-level PM2.5 spike (${worstPeak ? worstPeak.pm2_5 : Math.round(currentPm * 1.3)} µg/m³). Cuts direct pulmonary intake by ~65%.`,
          protects: protectsVulnerable,
          effort: 'Low',
          cost: 'Free',
        },
        {
          timeRange: '12:30 - 15:00',
          action: `Optimal 15-minute cross-ventilation window around ${bestWindow ? bestWindow.time : '14:00'} & indoor exercise.`,
          why: 'Solar heating warms the ground surface and increases boundary layer height, temporarily reducing particulate density.',
          impact: `Airs out stale CO2 during the day's lowest pollution trough (${bestWindow ? bestWindow.pm2_5 : Math.round(currentPm * 0.7)} µg/m³).`,
          protects: 'Whole household alertness and indoor air freshness',
          effort: 'Low',
          cost: 'Free',
        },
        {
          timeRange: '17:30 - 20:30',
          action: 'Evening commute protection (N95) & seal door thresholds with damp cloths.',
          why: 'Evening traffic rush coincides with falling temperatures, triggering secondary winter smog entrapment.',
          impact: 'Blocks ambient particulate infiltration into bedrooms by up to 45%.',
          protects: protectsVulnerable,
          effort: 'Low',
          cost: 'Free',
        },
        {
          timeRange: '21:30 - 06:00',
          action: profile.ownsAirPurifier
            ? 'Pre-filter bedroom on High for 30 mins, then run on Night Mode while sleeping.'
            : 'Run DIY MERV-13 Box Fan Purifier in closed bedroom with draft seal under door.',
          why: 'During 8 hours of sleep, deep diaphragmatic breathing deposits fine particles directly into pulmonary capillaries.',
          impact: 'Maintains sleeping zone PM2.5 under 35 µg/m³, cutting overnight cardiovascular stress by over 60%.',
          protects: protectsVulnerable,
          effort: 'Moderate',
          cost: profile.ownsAirPurifier ? 'Free' : 'Approx ₹1,500 for fan + filter',
        },
      ];

  // 2. Evidence-Based Indoor Hacks (Strictly no houseplants!)
  const indoorHacks: PlanItem[] = [
    {
      title: 'Wet-Mopping with Damp Microfiber (Zero Dry Sweeping)',
      why: 'Traditional broom sweeping (jhadu) re-suspends settled PM10 and PM2.5 into the breathing zone for 2 to 4 hours.',
      impact: 'Eliminates dust re-suspension and reduces indoor PM10 by 30% to 50% immediately.',
      protects: 'Crawling toddlers, children playing on floors, and asthma patients',
      effort: 'Low',
      cost: 'Free',
    },
    {
      title: 'Damp Towel Draft Stoppers on Exterior Doors & Window Sills',
      why: 'Even closed windows in Indian urban homes leak outside smog through frame gaps during high-pressure nights.',
      impact: 'Reduces passive outdoor air infiltration into sealed rooms by 40% to 60%.',
      protects: 'Sleeping quarters and vulnerable family members',
      effort: 'Low',
      cost: 'Free',
    },
    {
      title: 'Zero Agarbatti (Incense) & Zero Mosquito Coils',
      why: 'Burning one mosquito coil emits particulate mass equivalent to 75-100 cigarettes. Agarbatti emits heavy carcinogenic PAHs.',
      impact: 'Avoids an immediate indoor PM2.5 spike of 400 - 800 µg/m³ in confined rooms.',
      protects: 'All family members, especially developing lungs of children',
      effort: 'Low',
      cost: 'Saves money',
    },
  ];

  if (!profile.ownsAirPurifier) {
    indoorHacks.unshift({
      title: 'DIY Box Fan + MERV-13 Air Filter',
      why: 'A standard ₹1,200 box fan sealed to a ₹700 MERV-13 furnace filter delivers Clean Air Delivery Rates comparable to ₹15,000 units.',
      impact: 'Cuts room PM2.5 concentrations by 50% to 70% within 45 minutes.',
      protects: 'Entire household, especially overnight',
      effort: 'Moderate (15-min tape assembly)',
      cost: 'Approx ₹1,500 - ₹2,000 (fits your monthly budget)',
    });
  }

  // 3. Low-Emission Daily Swaps
  const swaps: PlanItem[] = [];

  // Commute swap
  if (profile.commute.mode === 'two_wheeler' || profile.commute.mode === 'car_cab') {
    const isCar = profile.commute.mode === 'car_cab';
    swaps.push({
      title: `Swap ${isCar ? 'Single-Occupancy Car' : 'Two-Wheeler'} for Metro / Transit`,
      why: 'Two-wheeler riders directly inhale toxic roadside tailpipe emissions. Cars contribute significant NOx and carbon emissions.',
      impact: `Avoids ~${Math.round(currentPm * 0.8)} µg/m³ direct road exhaust intake and saves approx ${(profile.commute.distanceKm * 0.15).toFixed(1)} kg CO2/day.`,
      protects: 'Commuter and urban air basin',
      effort: 'Moderate',
      cost: 'Saves petrol costs',
    });
  }

  // Cooking swap
  if (profile.cookingFuel === 'chulha_biomass_kerosene' || profile.cookingFuel === 'lpg') {
    swaps.push({
      title: 'Use Induction Plate / Microwave with Kitchen Exhaust On',
      why: 'Gas flame and biomass combustion generate nitrogen dioxide (NO2) and carbon monoxide that irritate bronchial airways.',
      impact: 'Reduces indoor peak NO2 spikes by ~70% and cuts daily carbon emissions by ~0.8 kg.',
      protects: 'Person cooking, infants and elderly sitting nearby',
      effort: 'Low',
      cost: 'Under ₹2,000 for induction cooktop',
    });
  }

  // Heating swap
  if (profile.heatingMethod === 'angithi_wood_coal') {
    swaps.push({
      title: 'Replace Coal/Wood Angithi with Sealed Bed Warming',
      why: 'Angithis in closed winter rooms cause fatal carbon monoxide accumulation and hazardous indoor smoke.',
      impact: 'Completely eliminates lethal indoor CO risk and cuts ~3.5 kg CO2/day.',
      protects: 'Whole household from acute carbon monoxide poisoning',
      effort: 'Moderate',
      cost: '₹300 for hot water bottles / ₹1,200 for electric blanket',
    });
  } else {
    swaps.push({
      title: 'Direct Radiant Heating vs Open Drafts',
      why: 'Targeted heating of living/sleeping zone allows keeping room doors closed, preserving clean air pockets.',
      impact: 'Maintains warm micro-climate while keeping room sealed from cold outdoor smog.',
      protects: 'Elderly and infants susceptible to hypothermia',
      effort: 'Low',
      cost: 'Low electricity usage',
    });
  }

  const householdHealthSummary = isClean
    ? `Air quality in ${profile.city} is ${cpcb} (PM2.5: ${Math.round(currentPm)} µg/m³). Normal outdoor activity and natural window ventilation are safe for ${protectsVulnerable}.`
    : isModerate
    ? `Air quality in ${profile.city} is Moderate (PM2.5: ${Math.round(currentPm)} µg/m³). Light precautions near traffic are advised for ${protectsVulnerable}.`
    : `In ${profile.city}, elevated smog (${cpcb}, PM2.5: ${Math.round(currentPm)} µg/m³) requires sealing peaks and protecting ${protectsVulnerable}.`;

  return {
    routine,
    indoorHacks,
    swaps,
    householdHealthSummary,
    generatedBy: 'rule-based',
  };
}
