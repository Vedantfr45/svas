'use client';

import React, { useState, useMemo } from 'react';
import { AirForecastData, UserProfile, CpcbCategory } from '@/types';
import { getCpcbAccent, getHouseholdHealthAdvisory, analyzeForecastWindows } from '@/lib/aqi';
import { generateShareAdvisoryText, shareAdvisory } from '@/lib/share';
import { SmogSkyCanvas } from './SmogSkyCanvas';
import { ForecastWaveStrip } from './ForecastWaveStrip';
import { MapPin, RefreshCw, Share2, Check } from 'lucide-react';

interface AqiBoxHeroProps {
  profile: UserProfile | null;
  airData: AirForecastData;
  onOpenProfile: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

function getHeroHeadline(category: CpcbCategory): string {
  switch (category) {
    case 'Good':
    case 'Satisfactory':
      return 'Clear skies';
    case 'Severe':
      return 'Severe smog';
    default:
      return `${category} air`;
  }
}

/**
 * Full-width Today Hero card displaying live PM2.5, CPCB NAQI, secondary
 * pollutants, procedural sky canvas, share button, and 48h forecast wave.
 */
export function AqiBoxHero({
  profile,
  airData,
  onOpenProfile,
  onRefresh,
  isRefreshing,
}: AqiBoxHeroProps): React.ReactElement {
  const [shareCopied, setShareCopied] = useState(false);

  const current = airData.current;
  const cityName = profile?.city || airData.city || 'Delhi';
  const accent = getCpcbAccent(current.cpcb_category);
  const advisory = getHouseholdHealthAdvisory(profile, current);
  const { bestWindow } = analyzeForecastWindows(airData.hourly);

  const formattedDate = useMemo(() => {
    return new Date().toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    });
  }, []);

  const handleShare = async (): Promise<void> => {
    const text = generateShareAdvisoryText(
      cityName,
      current,
      profile,
      profile?.preferredLanguage || 'en'
    );

    const result = await shareAdvisory({
      title: `SVAS Smog Advisory: ${cityName}`,
      text,
    });

    if (result.copied || result.shared) {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 3000);
    }
  };

  return (
    <section
      id="demo-today-hero"
      aria-label="Current Air Quality Overview"
      className="relative w-full min-h-[340px] rounded-[32px] overflow-hidden border border-white/[0.1] bg-[#0d223c] shadow-2xl"
    >
      <SmogSkyCanvas pm25={current.pm2_5} />

      <div className="relative z-10 flex flex-col justify-between min-h-[340px] px-5 py-5 sm:px-8 sm:py-6 gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs font-light text-white/70">
            <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
            <span>Live forecast · Open-Meteo</span>
          </div>

          <div className="flex items-center gap-2.5 mx-auto sm:mx-0">
            <button
              type="button"
              onClick={onOpenProfile}
              className="flex items-center gap-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] backdrop-blur-md border border-white/[0.12] px-3.5 py-1 text-xs font-normal text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              aria-label={`Change city or household profile (currently ${cityName})`}
            >
              <MapPin className="h-3.5 w-3.5 text-white/75" strokeWidth={1.25} />
              <span>{cityName}, India</span>
            </button>
            <span className="text-xs font-light text-white/65 hidden md:inline">
              {formattedDate}
            </span>
          </div>

          <div className="flex items-center gap-2 ml-auto sm:ml-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] backdrop-blur-md border border-white/[0.12] px-3.5 py-1 text-xs font-light text-white transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              aria-label="Refresh air quality data"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-white/80 ${isRefreshing ? 'animate-spin' : ''}`}
                strokeWidth={1.25}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              id="demo-share-btn"
              onClick={() => void handleShare()}
              className="flex items-center gap-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] backdrop-blur-md border border-white/[0.12] px-3.5 py-1 text-xs font-light text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              aria-label="Share WhatsApp smog advisory"
            >
              {shareCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.5} />
                  <span className="text-emerald-300">Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5 text-white/80" strokeWidth={1.25} />
                  <span>Share advisory</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 my-auto">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
            <div className="flex items-baseline gap-2.5">
              <span className="text-7xl sm:text-8xl font-extralight tracking-tight text-white leading-none tabular-nums">
                {Math.round(current.pm2_5)}
              </span>
              <div className="flex flex-col text-white/65 font-light text-xs leading-tight">
                <span>µg/m³</span>
                <span className="text-white/50">PM2.5</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] border border-white/[0.12] px-3 py-0.5 text-[11px] font-light text-white/90">
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: accent.hex,
                    boxShadow: `0 0 6px ${accent.glow}`,
                  }}
                />
                <span>
                  {current.cpcb_category} · CPCB {current.cpcb_naqi}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-light text-white tracking-tight leading-none">
                {getHeroHeadline(current.cpcb_category)}
              </h1>

              <p className="text-xs sm:text-sm font-light text-white/70 max-w-md leading-snug">
                {advisory.headline}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 lg:w-[460px] shrink-0">
            <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/[0.1] px-3.5 py-2.5 space-y-0.5">
              <span className="text-[11px] font-light text-white/60 block">PM10</span>
              <span className="text-xl font-light text-white tabular-nums block leading-tight">
                {Math.round(current.pm10)}
              </span>
              <span className="text-[10px] font-light text-white/45 block">µg/m³</span>
            </div>

            <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/[0.1] px-3.5 py-2.5 space-y-0.5">
              <span className="text-[11px] font-light text-white/60 block">NO₂</span>
              <span className="text-xl font-light text-white tabular-nums block leading-tight">
                {Math.round(current.nitrogen_dioxide)}
              </span>
              <span className="text-[10px] font-light text-white/45 block">µg/m³</span>
            </div>

            <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/[0.1] px-3.5 py-2.5 space-y-0.5">
              <span className="text-[11px] font-light text-white/60 block">O₃</span>
              <span className="text-xl font-light text-white tabular-nums block leading-tight">
                {Math.round(current.ozone)}
              </span>
              <span className="text-[10px] font-light text-white/45 block">µg/m³</span>
            </div>

            <div className="rounded-2xl bg-white/[0.06] backdrop-blur-md border border-white/[0.1] px-3.5 py-2.5 space-y-0.5">
              <span className="text-[11px] font-light text-white/60 block">US AQI</span>
              <span className="text-xl font-light text-white tabular-nums block leading-tight">
                {current.us_aqi}
              </span>
              <span className="text-[10px] font-light text-white/55 truncate block">
                {current.us_category}
              </span>
            </div>
          </div>
        </div>

        <ForecastWaveStrip hourly={airData.hourly} accent={accent} bestWindow={bestWindow} />
      </div>
    </section>
  );
}
