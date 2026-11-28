import {
  CpcbCategory,
  UsAqiCategory,
  UserProfile,
  CurrentAirData,
  HourlyAirPoint,
} from '@/types';
import {
  CPCB_NAQI_CAP,
  CpcbBreakpoint,
  PM10_BREAKPOINTS,
  PM25_BREAKPOINTS,
} from '@/lib/constants';

export {
  getCpcbAccent,
  getAqiAtmosphereTheme,
  type CpcbAccent,
  type AqiAtmosphereTheme,
} from '@/lib/aqi-theme';

/** Household health advisory summary returned by `getHouseholdHealthAdvisory`. */
export interface HouseholdHealthAdvisory {
  headline: string;
  advisory: string;
  vulnerabilityWarning: string | null;
  safeVentilationTip: string;
}

/** Forecast window summary returned by `analyzeForecastWindows`. */
export interface ForecastWindowAnalysis {
  bestWindow: {
    time: string;
    rawTime: string;
    dayLabel: 'today' | 'tomorrow';
    index: number;
    pm2_5: number;
    label: string;
  } | null;
  worstPeak: {
    time: string;
    rawTime: string;
    pm2_5: number;
    label: string;
  } | null;
}

function calculateSubIndex(
  concentration: number,
  breakpoints: readonly CpcbBreakpoint[]
): number {
  if (concentration <= 0) return 0;

  for (const bp of breakpoints) {
    if (concentration >= bp.cLow && concentration <= bp.cHigh) {
      const index =
        bp.iLow + ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (concentration - bp.cLow);
      return Math.round(index);
    }
  }

  const last = breakpoints[breakpoints.length - 1];
  if (concentration > last.cHigh) {
    const extra =
      ((last.iHigh - last.iLow) / (last.cHigh - last.cLow)) * (concentration - last.cHigh);
    return Math.min(Math.round(last.iHigh + extra), CPCB_NAQI_CAP);
  }

  return 0;
}

/** Categorize a numeric CPCB NAQI score into its official Indian category. */
export function getCpcbCategory(naqi: number): CpcbCategory {
  if (naqi <= 50) return 'Good';
  if (naqi <= 100) return 'Satisfactory';
  if (naqi <= 200) return 'Moderate';
  if (naqi <= 300) return 'Poor';
  if (naqi <= 400) return 'Very Poor';
  return 'Severe';
}

/** Calculate Indian CPCB NAQI from PM2.5 and PM10 concentrations (µg/m³). */
export function calculateCpcbNaqi(
  pm25: number,
  pm10: number
): { naqi: number; category: CpcbCategory } {
  const pm25Sub = calculateSubIndex(pm25, PM25_BREAKPOINTS);
  const pm10Sub = calculateSubIndex(pm10, PM10_BREAKPOINTS);
  const naqi = Math.max(pm25Sub, pm10Sub);
  return { naqi, category: getCpcbCategory(naqi) };
}

/** Categorize a numeric US EPA AQI score. */
export function getUsAqiCategory(usAqi: number): UsAqiCategory {
  if (usAqi <= 50) return 'Good';
  if (usAqi <= 100) return 'Moderate';
  if (usAqi <= 150) return 'Unhealthy for Sensitive Groups';
  if (usAqi <= 200) return 'Unhealthy';
  if (usAqi <= 300) return 'Very Unhealthy';
  return 'Hazardous';
}

/** Generate plain-language, household-specific health advisory for current air quality. */
export function getHouseholdHealthAdvisory(
  profile: UserProfile | null,
  current: CurrentAirData
): HouseholdHealthAdvisory {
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
      advisory =
        'Ambient air poses minimal health risk. Ideal time for outdoor activity and room airing.';
      break;
    case 'Satisfactory':
      headline = 'Air Quality is Acceptable';
      advisory =
        'Minor breathing discomfort may occur only in highly sensitive individuals during intense exercise.';
      break;
    case 'Moderate':
      headline = 'Elevated Particulates Detected';
      advisory =
        'Noticeable haze. People with existing respiratory issues should limit strenuous outdoor activity.';
      if (hasVulnerable) {
        vulnerabilityWarning = `Recommended caution for your household's ${memberList}. Consider wearing an N95 mask near high-traffic roads.`;
      }
      break;
    case 'Poor':
      headline = 'Health Advisory: Smog Alert';
      advisory =
        'Breathing discomfort likely for most people on prolonged outdoor exposure. Avoid outdoor running.';
      if (hasVulnerable) {
        vulnerabilityWarning = `High risk for your ${memberList}. Keep all windows closed and avoid non-essential morning outdoor trips.`;
      }
      break;
    case 'Very Poor':
      headline = 'Urgent Health Warning: Thick Smog';
      advisory =
        'Respiratory illness possible on prolonged exposure. Significant risk of lung irritation and acute cough.';
      if (hasVulnerable) {
        vulnerabilityWarning = `Critical advisory for your ${memberList}: Remain strictly indoors, run air filtration/DIY box fan, and ensure inhaler medicines are readily available.`;
      }
      break;
    case 'Severe':
      headline = 'Public Health Emergency: Severe Smog';
      advisory =
        'Extremely toxic air. Even healthy individuals risk serious respiratory and cardiovascular stress.';
      vulnerabilityWarning = hasVulnerable
        ? `EMERGENCY ALERT: Extremely dangerous for your ${memberList}. Seal door/window gaps with damp towels. Absolutely no outdoor exertion. Use well-fitted N95/N99 if stepping outside.`
        : 'EMERGENCY: Toxic air levels. Minimize outdoor exposure, seal home drafts, and wear N95 masks for unavoidable transit.';
      break;
  }

  const safeVentilationTip =
    pm25 > 150
      ? 'Winter inversion traps peak pollutants between 10 PM and 10 AM. Ventilate only if needed between 1:00 PM and 3:30 PM when solar heating dilutes ground smoke.'
      : 'Midday (12 PM - 3 PM) is usually the optimal window for brief cross-ventilation as ground winds pick up.';

  return { headline, advisory, vulnerabilityWarning, safeVentilationTip };
}

function formatHourLabel(iso: string): string {
  const match = iso.match(/^\d{4}-\d{2}-\d{2}T(\d{2}):(\d{2})$/);
  if (match) return `${match[1]}:${match[2]}`;
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

/** Scan the next 24 hours of hourly forecast for the cleanest ventilation window and worst peak. */
export function analyzeForecastWindows(hourly: HourlyAirPoint[]): ForecastWindowAnalysis {
  if (!hourly || hourly.length === 0) {
    return { bestWindow: null, worstPeak: null };
  }

  const slice = hourly.slice(0, 24);
  let minIdx = 0;
  let maxIdx = 0;

  for (let i = 1; i < slice.length; i++) {
    if (slice[i].pm2_5 < slice[minIdx].pm2_5) minIdx = i;
    if (slice[i].pm2_5 > slice[maxIdx].pm2_5) maxIdx = i;
  }

  const minPoint = slice[minIdx];
  const maxPoint = slice[maxIdx];
  const baseDate = slice[0].time.slice(0, 10);
  const minDate = minPoint.time.slice(0, 10);
  const dayLabel: 'today' | 'tomorrow' = minDate === baseDate ? 'today' : 'tomorrow';
  const minTimeStr = formatHourLabel(minPoint.time);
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
      time: formatHourLabel(maxPoint.time),
      rawTime: maxPoint.time,
      pm2_5: Math.round(maxPoint.pm2_5),
      label: `Peak toxicity spike around ${formatHourLabel(maxPoint.time)} (${Math.round(maxPoint.pm2_5)} µg/m³)`,
    },
  };
}
