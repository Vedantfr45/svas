import { CpcbCategory, UsAqiCategory, UserProfile, CurrentAirData, HourlyAirPoint } from '@/types';

/**
 * Breakpoints for CPCB (India Central Pollution Control Board) NAQI
 */
interface CpcbBreakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
  category: CpcbCategory;
}

const PM25_BREAKPOINTS: CpcbBreakpoint[] = [
  { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50, category: 'Good' },
  { cLow: 31, cHigh: 60, iLow: 51, iHigh: 100, category: 'Satisfactory' },
  { cLow: 61, cHigh: 90, iLow: 101, iHigh: 200, category: 'Moderate' },
  { cLow: 91, cHigh: 120, iLow: 201, iHigh: 300, category: 'Poor' },
  { cLow: 121, cHigh: 250, iLow: 301, iHigh: 400, category: 'Very Poor' },
  { cLow: 251, cHigh: 380, iLow: 401, iHigh: 500, category: 'Severe' },
];

const PM10_BREAKPOINTS: CpcbBreakpoint[] = [
  { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50, category: 'Good' },
  { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100, category: 'Satisfactory' },
  { cLow: 101, cHigh: 250, iLow: 101, iHigh: 200, category: 'Moderate' },
  { cLow: 251, cHigh: 350, iLow: 201, iHigh: 300, category: 'Poor' },
  { cLow: 351, cHigh: 430, iLow: 301, iHigh: 400, category: 'Very Poor' },
  { cLow: 431, cHigh: 550, iLow: 401, iHigh: 500, category: 'Severe' },
];

/**
 * Calculates sub-index using CPCB linear interpolation formula:
 * I = I_low + ((I_high - I_low) / (C_high - C_low)) * (C - C_low)
 */
function calculateSubIndex(concentration: number, breakpoints: CpcbBreakpoint[]): number {
  if (concentration <= 0) return 0;

  for (const bp of breakpoints) {
    if (concentration >= bp.cLow && concentration <= bp.cHigh) {
      const index = bp.iLow + ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (concentration - bp.cLow);
      return Math.round(index);
    }
  }

  // If concentration exceeds the top threshold, extrapolate Severe linearly
  const last = breakpoints[breakpoints.length - 1];
  if (concentration > last.cHigh) {
    const extra = ((last.iHigh - last.iLow) / (last.cHigh - last.cLow)) * (concentration - last.cHigh);
    return Math.min(Math.round(last.iHigh + extra), 600); // cap index at 600
  }

  return 0;
}

/**
 * Categorize CPCB NAQI score
 */
export function getCpcbCategory(naqi: number): CpcbCategory {
  if (naqi <= 50) return 'Good';
  if (naqi <= 100) return 'Satisfactory';
  if (naqi <= 200) return 'Moderate';
  if (naqi <= 300) return 'Poor';
  if (naqi <= 400) return 'Very Poor';
  return 'Severe';
}

export interface CpcbAccent {
  category: CpcbCategory;
  hex: string;
  dotBg: string;
  text: string;
  glow: string;
  hazeHex: string;
}

/**
 * Return accent styling driven strictly by live CPCB category
 * (green -> yellow -> orange -> red -> maroon, no purple)
 */
export function getCpcbAccent(category?: CpcbCategory | string | null): CpcbAccent {
  switch (category) {
    case 'Good':
      return {
        category: 'Good',
        hex: '#10b981', // green
        dotBg: 'bg-[#10b981]',
        text: 'text-[#10b981]',
        glow: 'rgba(16, 185, 129, 0.5)',
        hazeHex: '#38bdf8', // clear sky blue
      };
    case 'Satisfactory':
      return {
        category: 'Satisfactory',
        hex: '#84cc16', // yellow-green
        dotBg: 'bg-[#84cc16]',
        text: 'text-[#84cc16]',
        glow: 'rgba(132, 204, 22, 0.5)',
        hazeHex: '#cbd5e1', // pale grey
      };
    case 'Moderate':
      return {
        category: 'Moderate',
        hex: '#eab308', // yellow
        dotBg: 'bg-[#eab308]',
        text: 'text-[#eab308]',
        glow: 'rgba(234, 179, 8, 0.5)',
        hazeHex: '#e2d5a3', // grey-yellow
      };
    case 'Poor':
      return {
        category: 'Poor',
        hex: '#f97316', // orange
        dotBg: 'bg-[#f97316]',
        text: 'text-[#f97316]',
        glow: 'rgba(249, 115, 22, 0.5)',
        hazeHex: '#d4a373', // yellow-amber
      };
    case 'Very Poor':
      return {
        category: 'Very Poor',
        hex: '#ef4444', // red
        dotBg: 'bg-[#ef4444]',
        text: 'text-[#ef4444]',
        glow: 'rgba(239, 68, 68, 0.5)',
        hazeHex: '#b07d62', // yellow-brown
      };
    case 'Severe':
    default:
      return {
        category: 'Severe',
        hex: '#881337', // maroon (no purple!)
        dotBg: 'bg-[#881337]',
        text: 'text-[#881337] dark:text-[#fda4af]',
        glow: 'rgba(136, 19, 55, 0.5)',
        hazeHex: '#6f4e37', // deep acrid brown
      };
  }
}

/**
 * Calculate Indian CPCB NAQI from PM2.5 and PM10 concentrations (µg/m³)
 */
export function calculateCpcbNaqi(pm25: number, pm10: number): { naqi: number; category: CpcbCategory } {
  const pm25Sub = calculateSubIndex(pm25, PM25_BREAKPOINTS);
  const pm10Sub = calculateSubIndex(pm10, PM10_BREAKPOINTS);

  const naqi = Math.max(pm25Sub, pm10Sub);
  return {
    naqi,
    category: getCpcbCategory(naqi),
  };
}

/**
 * Categorize US AQI score
 */
export function getUsAqiCategory(usAqi: number): UsAqiCategory {
  if (usAqi <= 50) return 'Good';
  if (usAqi <= 100) return 'Moderate';
  if (usAqi <= 150) return 'Unhealthy for Sensitive Groups';
  if (usAqi <= 200) return 'Unhealthy';
  if (usAqi <= 300) return 'Very Unhealthy';
  return 'Hazardous';
}

/**
 * Get dynamic atmospheric theme CSS classes and hex colors according to AQI level
 */
export function getAqiAtmosphereTheme(cpcbNaqi: number, usAqi: number) {
  // Use worst of CPCB vs US AQI for atmospheric tint
  const effectiveAqi = Math.max(cpcbNaqi, usAqi);

  if (effectiveAqi <= 50) {
    return {
      name: 'good',
      label: 'Good Air',
      bgGradient: 'from-[#06120d] via-[#091b13] to-[#040d09]',
      glowColor: 'rgba(16, 185, 129, 0.18)',
      borderColor: 'border-emerald-500/20',
      badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
      textColor: 'text-emerald-400',
      accentHex: '#10b981',
      fogOpacity: 0.25,
    };
  }
  if (effectiveAqi <= 100) {
    return {
      name: 'satisfactory',
      label: 'Satisfactory / Moderate',
      bgGradient: 'from-[#10140c] via-[#171f11] to-[#0b0e08]',
      glowColor: 'rgba(132, 204, 22, 0.18)',
      borderColor: 'border-lime-500/20',
      badgeColor: 'bg-lime-500/10 text-lime-400 border-lime-500/30',
      textColor: 'text-lime-400',
      accentHex: '#84cc16',
      fogOpacity: 0.35,
    };
  }
  if (effectiveAqi <= 200) {
    return {
      name: 'moderate',
      label: 'Moderate / Caution',
      bgGradient: 'from-[#15120a] via-[#211a0c] to-[#0d0b06]',
      glowColor: 'rgba(245, 158, 11, 0.20)',
      borderColor: 'border-amber-500/20',
      badgeColor: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
      textColor: 'text-amber-400',
      accentHex: '#f59e0b',
      fogOpacity: 0.5,
    };
  }
  if (effectiveAqi <= 300) {
    return {
      name: 'poor',
      label: 'Poor / Unhealthy',
      bgGradient: 'from-[#1c0f09] via-[#291309] to-[#120a06]',
      glowColor: 'rgba(249, 115, 22, 0.22)',
      borderColor: 'border-orange-500/25',
      badgeColor: 'bg-orange-500/10 text-orange-400 border-orange-500/30',
      textColor: 'text-orange-400',
      accentHex: '#f97316',
      fogOpacity: 0.65,
    };
  }
  if (effectiveAqi <= 400) {
    return {
      name: 'veryPoor',
      label: 'Very Poor / Severe Risk',
      bgGradient: 'from-[#1a0808] via-[#2a0c0c] to-[#110505]',
      glowColor: 'rgba(239, 68, 68, 0.25)',
      borderColor: 'border-red-500/30',
      badgeColor: 'bg-red-500/10 text-red-400 border-red-500/30',
      textColor: 'text-red-400',
      accentHex: '#ef4444',
      fogOpacity: 0.8,
    };
  }
  return {
    name: 'severe',
    label: 'Severe / Toxic Haze',
    bgGradient: 'from-[#140409] via-[#220710] to-[#0c0205]',
    glowColor: 'rgba(185, 28, 28, 0.35)',
    borderColor: 'border-rose-600/40',
    badgeColor: 'bg-rose-600/20 text-rose-300 border-rose-500/40',
    textColor: 'text-rose-400',
    accentHex: '#b91c1c',
    fogOpacity: 0.95,
  };
}

/**
 * Generate plain-language, household-specific health impact statement
 */
export function getHouseholdHealthAdvisory(
  profile: UserProfile | null,
  current: CurrentAirData
): {
  headline: string;
  advisory: string;
  vulnerabilityWarning: string | null;
  safeVentilationTip: string;
} {
  const cpcb = current.cpcb_category;
  const pm25 = Math.round(current.pm2_5);

  let headline = `Air Quality is ${cpcb} (PM2.5: ${pm25} µg/m³)`;
  let advisory = 'Normal breathing conditions for healthy individuals.';
  let vulnerabilityWarning: string | null = null;

  const vulnerableMembers: string[] = [];
  if (profile?.household.hasKids) vulnerableMembers.push('children');
  if (profile?.household.hasElderly) vulnerableMembers.push('elderly members');
  if (profile?.household.hasAsthmaOrHeart) vulnerableMembers.push('asthma / heart patients');
  if (profile?.household.isPregnant) vulnerableMembers.push('pregnant mothers');

  const hasVulnerable = vulnerableMembers.length > 0;
  const memberList = vulnerableMembers.join(', ');

  switch (cpcb) {
    case 'Good':
      headline = 'Air Quality is Clean';
      advisory = 'Ambient air poses minimal health risk. Ideal time for outdoor activity and room airing.';
      break;
    case 'Satisfactory':
      headline = 'Air Quality is Acceptable';
      advisory = 'Minor breathing discomfort may occur only in highly sensitive individuals during intense exercise.';
      break;
    case 'Moderate':
      headline = 'Elevated Particulates Detected';
      advisory = 'Noticeable haze. People with existing respiratory issues should limit strenuous outdoor activity.';
      if (hasVulnerable) {
        vulnerabilityWarning = `Recommended caution for your household's ${memberList}. Consider wearing an N95 mask near high-traffic roads.`;
      }
      break;
    case 'Poor':
      headline = 'Health Advisory: Smog Alert';
      advisory = 'Breathing discomfort likely for most people on prolonged outdoor exposure. Avoid outdoor running.';
      if (hasVulnerable) {
        vulnerabilityWarning = `High risk for your ${memberList}. Keep all windows closed and avoid non-essential morning outdoor trips.`;
      }
      break;
    case 'Very Poor':
      headline = 'Urgent Health Warning: Thick Smog';
      advisory = 'Respiratory illness possible on prolonged exposure. Significant risk of lung irritation and acute cough.';
      if (hasVulnerable) {
        vulnerabilityWarning = `Critical advisory for your ${memberList}: Remain strictly indoors, run air filtration/DIY box fan, and ensure inhaler medicines are readily available.`;
      }
      break;
    case 'Severe':
      headline = 'Public Health Emergency: Severe Smog';
      advisory = 'Extremely toxic air. Even healthy individuals risk serious respiratory and cardiovascular stress.';
      vulnerabilityWarning = hasVulnerable
        ? `EMERGENCY ALERT: Extremely dangerous for your ${memberList}. Seal door/window gaps with damp towels. Absolutely no outdoor exertion. Use well-fitted N95/N99 if stepping outside.`
        : 'EMERGENCY: Toxic air levels. Minimize outdoor exposure, seal home drafts, and wear N95 masks for unavoidable transit.';
      break;
  }

  // Ventilation window guidance
  const safeVentilationTip =
    pm25 > 150
      ? 'Winter inversion traps peak pollutants between 10 PM and 10 AM. Ventilate only if needed between 1:00 PM and 3:30 PM when solar heating dilutes ground smoke.'
      : 'Midday (12 PM - 3 PM) is usually the optimal window for brief cross-ventilation as ground winds pick up.';

  return {
    headline,
    advisory,
    vulnerabilityWarning,
    safeVentilationTip,
  };
}

/**
 * Scan hourly forecast for best ventilation window and worst peak
 */
export function analyzeForecastWindows(hourly: HourlyAirPoint[]): {
  bestWindow: {
    time: string;
    rawTime: string;
    dayLabel: 'today' | 'tomorrow';
    index: number;
    pm2_5: number;
    label: string;
  } | null;
  worstPeak: { time: string; rawTime: string; pm2_5: number; label: string } | null;
} {
  if (!hourly || hourly.length === 0) {
    return { bestWindow: null, worstPeak: null };
  }

  // Consider next 24 hours from current local hour
  const slice = hourly.slice(0, 24);

  let minIdx = 0;
  let maxIdx = 0;

  for (let i = 1; i < slice.length; i++) {
    if (slice[i].pm2_5 < slice[minIdx].pm2_5) minIdx = i;
    if (slice[i].pm2_5 > slice[maxIdx].pm2_5) maxIdx = i;
  }

  const minPoint = slice[minIdx];
  const maxPoint = slice[maxIdx];

  const formatTime = (iso: string) => {
    try {
      const match = iso.match(/^\d{4}-\d{2}-\d{2}T(\d{2}):(\d{2})$/);
      if (match) {
        return `${match[1]}:${match[2]}`;
      }
      const d = new Date(iso);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    } catch {
      return iso;
    }
  };

  const baseDate = slice[0].time.slice(0, 10);
  const minDate = minPoint.time.slice(0, 10);
  const dayLabel: 'today' | 'tomorrow' = minDate === baseDate ? 'today' : 'tomorrow';
  const minTimeStr = formatTime(minPoint.time);
  const minPmRounded = Math.round(minPoint.pm2_5);

  return {
    bestWindow: {
      time: minTimeStr,
      rawTime: minPoint.time,
      dayLabel,
      index: minIdx,
      pm2_5: minPmRounded,
      label: `Cleanest: ${dayLabel} ${minTimeStr} · ${minPmRounded} µg/m³`,
    },
    worstPeak: {
      time: formatTime(maxPoint.time),
      rawTime: maxPoint.time,
      pm2_5: Math.round(maxPoint.pm2_5),
      label: `Peak toxicity spike around ${formatTime(maxPoint.time)} (${Math.round(maxPoint.pm2_5)} µg/m³)`,
    },
  };
}
