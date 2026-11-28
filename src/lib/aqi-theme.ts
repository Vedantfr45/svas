import { CpcbCategory } from '@/types';

/** Accent palette tokens driven by CPCB category. */
export interface CpcbAccent {
  category: CpcbCategory;
  hex: string;
  dotBg: string;
  text: string;
  glow: string;
  hazeHex: string;
}

/** Atmospheric theme tokens driven by overall AQI severity. */
export interface AqiAtmosphereTheme {
  name: string;
  label: string;
  bgGradient: string;
  glowColor: string;
  borderColor: string;
  badgeColor: string;
  textColor: string;
  accentHex: string;
  fogOpacity: number;
}

const CPCB_ACCENTS: Readonly<Record<CpcbCategory, CpcbAccent>> = {
  Good: {
    category: 'Good',
    hex: '#10b981',
    dotBg: 'bg-[#10b981]',
    text: 'text-[#10b981]',
    glow: 'rgba(16, 185, 129, 0.5)',
    hazeHex: '#38bdf8',
  },
  Satisfactory: {
    category: 'Satisfactory',
    hex: '#84cc16',
    dotBg: 'bg-[#84cc16]',
    text: 'text-[#84cc16]',
    glow: 'rgba(132, 204, 22, 0.5)',
    hazeHex: '#cbd5e1',
  },
  Moderate: {
    category: 'Moderate',
    hex: '#eab308',
    dotBg: 'bg-[#eab308]',
    text: 'text-[#eab308]',
    glow: 'rgba(234, 179, 8, 0.5)',
    hazeHex: '#e2d5a3',
  },
  Poor: {
    category: 'Poor',
    hex: '#f97316',
    dotBg: 'bg-[#f97316]',
    text: 'text-[#f97316]',
    glow: 'rgba(249, 115, 22, 0.5)',
    hazeHex: '#d4a373',
  },
  'Very Poor': {
    category: 'Very Poor',
    hex: '#ef4444',
    dotBg: 'bg-[#ef4444]',
    text: 'text-[#ef4444]',
    glow: 'rgba(239, 68, 68, 0.5)',
    hazeHex: '#b07d62',
  },
  Severe: {
    category: 'Severe',
    hex: '#881337',
    dotBg: 'bg-[#881337]',
    text: 'text-[#881337] dark:text-[#fda4af]',
    glow: 'rgba(136, 19, 55, 0.5)',
    hazeHex: '#6f4e37',
  },
};

/** Return accent styling driven strictly by live CPCB category. */
export function getCpcbAccent(category?: CpcbCategory | string | null): CpcbAccent {
  if (category && category in CPCB_ACCENTS) {
    return CPCB_ACCENTS[category as CpcbCategory];
  }
  return CPCB_ACCENTS.Severe;
}

/** Return dynamic atmospheric theme CSS classes and hex colors for an AQI level. */
export function getAqiAtmosphereTheme(cpcbNaqi: number, usAqi: number): AqiAtmosphereTheme {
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
