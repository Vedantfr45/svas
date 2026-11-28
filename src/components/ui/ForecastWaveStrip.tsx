'use client';

import React, { useState, useMemo, useId, useEffect } from 'react';
import { HourlyAirPoint } from '@/types';
import { CpcbAccent } from '@/lib/aqi';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ForecastWaveStripProps {
  hourly: HourlyAirPoint[];
  accent: CpcbAccent;
  bestWindow: {
    index: number;
    label: string;
  } | null;
}

function formatShortHour(iso: string, globalIndex: number): string {
  if (globalIndex === 0) return 'Now';
  const match = iso.match(/^\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})$/);
  if (match) return match[1];
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

/**
 * Interactive 48-hour PM2.5 forecast wave strip with glowing "Now" marker,
 * 24-hour cleanest-window pill, and horizontal scroll controls.
 */
export function ForecastWaveStrip({
  hourly,
  accent,
  bestWindow,
}: ForecastWaveStripProps): React.ReactElement | null {
  const [waveOffset, setWaveOffset] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const waveId = useId();

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const update = (): void => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const pointsPerPage = isMobile ? 5 : 8;
  const totalPoints = Math.min(hourly.length, 48);
  const maxOffset = Math.max(0, totalPoints - pointsPerPage);

  useEffect(() => {
    if (waveOffset > maxOffset) {
      setWaveOffset(maxOffset);
    }
  }, [waveOffset, maxOffset]);

  const visiblePoints = useMemo(() => {
    return hourly.slice(waveOffset, waveOffset + pointsPerPage).map((pt, i) => ({
      ...pt,
      globalIndex: waveOffset + i,
    }));
  }, [hourly, waveOffset, pointsPerPage]);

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

  if (!waveGeometry) return null;

  return (
    <div className="pt-2 border-t border-white/[0.08] flex items-center gap-2.5">
      <div className="flex-1 min-w-0 relative">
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
                <span aria-hidden="true">{bestWindow.index < waveOffset ? '←' : '→'}</span>
              </button>
            )}
          </div>
        )}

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

            <path d={waveGeometry.areaD} fill={`url(#area-${waveId})`} />
            <path
              d={waveGeometry.pathD}
              fill="none"
              stroke="rgba(255, 255, 255, 0.85)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />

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

      <div className="flex flex-col gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setWaveOffset((prev) => Math.max(0, prev - 4))}
          disabled={waveOffset === 0}
          className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-white/80 disabled:opacity-30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          aria-label="Previous forecast hours"
        >
          <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.25} />
        </button>
        <button
          type="button"
          onClick={() => setWaveOffset((prev) => Math.min(maxOffset, prev + 4))}
          disabled={waveOffset >= maxOffset}
          className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-white/80 disabled:opacity-30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          aria-label="Next forecast hours"
        >
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.25} />
        </button>
      </div>
    </div>
  );
}
