'use client';

import React, { useState, useMemo, useId, useEffect } from 'react';
import { AirForecastData, UserProfile, CpcbCategory } from '@/types';
import { getCpcbAccent, getHouseholdHealthAdvisory, analyzeForecastWindows } from '@/lib/aqi';
import { generateShareAdvisoryText, shareAdvisory } from '@/lib/share';
import { SmogSkyCanvas } from './SmogSkyCanvas';
import {
  MapPin,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Share2,
  Check,
} from 'lucide-react';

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

export function AqiBoxHero({
  profile,
  airData,
  onOpenProfile,
  onRefresh,
  isRefreshing,
}: AqiBoxHeroProps) {
  const [shareCopied, setShareCopied] = useState(false);
  const [waveOffset, setWaveOffset] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const waveId = useId();

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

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

  // Wave forecast window (5 points on mobile, 8 points on desktop across 48h from current hour)
  const pointsPerPage = isMobile ? 5 : 8;
  const totalPoints = Math.min(airData.hourly.length, 48);
  const maxOffset = Math.max(0, totalPoints - pointsPerPage);

  useEffect(() => {
    if (waveOffset > maxOffset) {
      setWaveOffset(maxOffset);
    }
  }, [waveOffset, maxOffset]);

  const visiblePoints = useMemo(() => {
    return airData.hourly.slice(waveOffset, waveOffset + pointsPerPage).map((pt, i) => ({
      ...pt,
      globalIndex: waveOffset + i,
    }));
  }, [airData.hourly, waveOffset, pointsPerPage]);

  const formatShortHour = (iso: string, globalIndex: number) => {
    if (globalIndex === 0) return 'Now';
    // Extract exact local HH:mm from Open-Meteo local wall-clock strings ("2026-11-27T19:00")
    const match = iso.match(/^\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})$/);
    if (match) return match[1];
    try {
      return new Date(iso).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
    } catch {
      return '';
    }
  };

  // Build smooth SVG wave geometry scaled strictly to visible min/max with ~15% padding
  const waveGeometry = useMemo(() => {
    if (visiblePoints.length < 2) return null;

    const w = 1000;
    const h = 76;
    const padX = 48;
    const padTop = 24;
    const padBottom = 10;
    const innerW = w - padX * 2;
    const innerH = h - padTop - padBottom;

    const vals = visiblePoints.map((p) => p.pm2_5);
    const minVal = Math.min(...vals);
    const maxVal = Math.max(...vals);
    const rawRange = Math.max(maxVal - minVal, 4);
    const padding = rawRange * 0.15;
    const yMin = minVal - padding;
    const yMax = maxVal + padding;
    const yRange = yMax - yMin || 1;

    const coords = visiblePoints.map((p, i) => {
      const x = padX + (i / (visiblePoints.length - 1)) * innerW;
      const y = padTop + innerH - ((p.pm2_5 - yMin) / yRange) * innerH;
      return { x, y, pt: p };
    });

    const pathD = coords.reduce((acc, c, i) => {
      if (i === 0) return `M ${c.x} ${c.y}`;
      const prev = coords[i - 1];
      const midX = (prev.x + c.x) / 2;
      return `${acc} C ${midX} ${prev.y}, ${midX} ${c.y}, ${c.x} ${c.y}`;
    }, '');

    const areaD = `${pathD} L ${coords[coords.length - 1].x} ${h} L ${coords[0].x} ${h} Z`;

    // Check if the 24h cleanest hour falls inside the currently visible wave range
    let bestPoint: (typeof coords)[number] | null = null;
    let isBestInView = false;
    if (bestWindow) {
      const localIdx = visiblePoints.findIndex((p) => p.globalIndex === bestWindow.index);
      if (localIdx !== -1) {
        bestPoint = coords[localIdx];
        isBestInView = true;
      }
    }

    return { w, h, coords, pathD, areaD, bestPoint, isBestInView };
  }, [visiblePoints, bestWindow]);

  const handleShare = async () => {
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
      {/* Procedural Live Smog Sky Canvas */}
      <SmogSkyCanvas pm25={current.pm2_5} />

      {/* Foreground Content Layer */}
      <div className="relative z-10 flex flex-col justify-between min-h-[340px] px-5 py-5 sm:px-8 sm:py-6 gap-5">
        {/* Top Row: Open-Meteo source left | Location + Date centre | Refresh + Share right */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Top Left */}
          <div className="hidden sm:flex items-center gap-2 text-xs font-light text-white/70">
            <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
            <span>Live forecast · Open-Meteo</span>
          </div>

          {/* Top Centre: Location Pin + Date */}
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

          {/* Top Right: Refresh & Share advisory */}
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
              onClick={handleShare}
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

        {/* Middle Row: Left Big Number + Category Pill + Headline + Advice | Right 4 Glass Stat Tiles */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 my-auto">
          {/* Left: Giant Number + Category + Advice */}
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
              {/* Category Pill with CPCB dot */}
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

          {/* Right: 4 Frosted Glass Stat Tiles */}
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

        {/* Bottom Row: Smooth White Forecast Wave + Glowing "Now" Dot + 24h "Cleanest" Label */}
        {waveGeometry && (
          <div className="pt-2 border-t border-white/[0.08] flex items-center gap-2.5">
            <div className="flex-1 min-w-0 relative">
              {/* Cleanest hour pill (from next 24h): positioned over point if visible, or pinned at right edge with arrow */}
              {bestWindow && (
                <div className="flex justify-end mb-1.5 sm:mb-1">
                  {waveGeometry.isBestInView && waveGeometry.bestPoint ? (
                    <div className="relative w-full h-6">
                      <span
                        className="absolute top-0 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/[0.14] border border-white/[0.2] px-2.5 py-0.5 text-xs font-normal text-white backdrop-blur-md"
                        style={{
                          left: `clamp(110px, ${(waveGeometry.bestPoint.x / waveGeometry.w) * 100}%, calc(100% - 110px))`,
                        }}
                      >
                        {bestWindow.label}
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const target = Math.min(
                          maxOffset,
                          Math.max(0, bestWindow.index - Math.floor(pointsPerPage / 2))
                        );
                        setWaveOffset(target);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-white/[0.14] hover:bg-white/[0.22] border border-white/[0.2] px-2.5 py-0.5 text-xs font-normal text-white backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                      title="Scroll wave to cleanest hour"
                    >
                      <span>{bestWindow.label}</span>
                      <span aria-hidden="true">
                        {bestWindow.index < waveOffset ? '←' : '→'}
                      </span>
                    </button>
                  )}
                </div>
              )}

              {/* Floating PM2.5 numbers above wave */}
              <div className="grid grid-cols-5 sm:grid-cols-8 gap-1 text-center mb-0.5">
                {waveGeometry.coords.map((c, idx) => (
                  <div key={idx} className="flex flex-col items-center">
                    <span
                      className={`text-xs font-light tabular-nums ${
                        c.pt.globalIndex === 0 ? 'text-white font-normal' : 'text-white/80'
                      }`}
                    >
                      {Math.round(c.pt.pm2_5)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Curved White Wave SVG */}
              <div className="relative w-full h-14">
                <svg
                  viewBox={`0 0 ${waveGeometry.w} ${waveGeometry.h}`}
                  className="w-full h-full overflow-visible"
                  preserveAspectRatio="none"
                >
                  <defs>
                    <linearGradient id={`area-${waveId}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
                      <stop offset="100%" stopColor="#ffffff" stopOpacity="0.0" />
                    </linearGradient>
                    <filter id={`glow-${waveId}`} x="-60%" y="-60%" width="220%" height="220%">
                      <feGaussianBlur stdDeviation="4" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>

                  {/* Soft translucent area fill under wave */}
                  <path d={waveGeometry.areaD} fill={`url(#area-${waveId})`} />

                  {/* Smooth white forecast curve */}
                  <path
                    d={waveGeometry.pathD}
                    fill="none"
                    stroke="rgba(255, 255, 255, 0.85)"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />

                  {/* Subtle marker dot on cleanest hour when visible */}
                  {waveGeometry.isBestInView && waveGeometry.bestPoint && (
                    <circle
                      cx={waveGeometry.bestPoint.x}
                      cy={waveGeometry.bestPoint.y}
                      r="3.5"
                      fill="#6ee7b7"
                      stroke="#ffffff"
                      strokeWidth="1.2"
                    />
                  )}

                  {/* Glowing dot at "Now" */}
                  {waveGeometry.coords.map((c, idx) =>
                    c.pt.globalIndex === 0 ? (
                      <g key={idx}>
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r="7"
                          fill={accent.hex}
                          opacity="0.45"
                          filter={`url(#glow-${waveId})`}
                        />
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r="3.5"
                          fill="#ffffff"
                          stroke={accent.hex}
                          strokeWidth="1.5"
                        />
                      </g>
                    ) : null
                  )}
                </svg>
              </div>

              {/* Time labels below wave */}
              <div className="grid grid-cols-5 sm:grid-cols-8 gap-1 text-center mt-0.5">
                {waveGeometry.coords.map((c, idx) => (
                  <div key={idx} className="flex justify-center">
                    <span
                      className={`text-[10px] sm:text-[11px] font-light tabular-nums ${
                        c.pt.globalIndex === 0 ? 'text-white font-normal' : 'text-white/55'
                      }`}
                    >
                      {formatShortHour(c.pt.time, c.pt.globalIndex)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Left / Right Scroll Arrows */}
            <div className="flex flex-col gap-1 shrink-0">
              <button
                onClick={() => setWaveOffset((prev) => Math.max(0, prev - 4))}
                disabled={waveOffset === 0}
                className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-white/80 disabled:opacity-30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                aria-label="Previous forecast hours"
              >
                <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.25} />
              </button>
              <button
                onClick={() => setWaveOffset((prev) => Math.min(maxOffset, prev + 4))}
                disabled={waveOffset >= maxOffset}
                className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-white/80 disabled:opacity-30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                aria-label="Next forecast hours"
              >
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.25} />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
