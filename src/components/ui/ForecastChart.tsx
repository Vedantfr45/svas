'use client';

import React, { useState, useId } from 'react';
import { HourlyAirPoint } from '@/types';

interface ForecastChartProps {
  hourly: HourlyAirPoint[];
}

export function ForecastChart({ hourly }: ForecastChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const chartId = useId();

  // Display 36 to 48 hours
  const points = hourly.slice(0, 36);
  if (points.length < 2) return null;

  const maxVal = Math.max(...points.map((p) => p.pm2_5), 100);
  const minVal = Math.min(...points.map((p) => p.pm2_5), 10);
  const range = maxVal - minVal || 1;

  const width = 800;
  const height = 180;
  const paddingX = 20;
  const paddingY = 24;

  const innerWidth = width - paddingX * 2;
  const innerHeight = height - paddingY * 2;

  const coords = points.map((p, idx) => {
    const x = paddingX + (idx / (points.length - 1)) * innerWidth;
    const y = paddingY + innerHeight - ((p.pm2_5 - minVal) / range) * innerHeight;
    return { x, y, point: p, idx };
  });

  // Construct SVG path
  const pathD = coords.reduce((acc, c, i) => {
    if (i === 0) return `M ${c.x} ${c.y}`;
    // smooth cubic bezier curve
    const prev = coords[i - 1];
    const midX = (prev.x + c.x) / 2;
    return `${acc} C ${midX} ${prev.y}, ${midX} ${c.y}, ${c.x} ${c.y}`;
  }, '');

  const areaD = `${pathD} L ${coords[coords.length - 1].x} ${height - paddingY} L ${coords[0].x} ${height - paddingY} Z`;

  // Active point for tooltip
  const activeCoord = hoverIndex !== null && coords[hoverIndex] ? coords[hoverIndex] : coords[0];

  const formatHour = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString([], { hour: 'numeric', hour12: true });
    } catch {
      return '';
    }
  };

  const formatDay = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString([], { weekday: 'short' });
    } catch {
      return '';
    }
  };

  return (
    <div className="relative rounded-[24px] bg-surface shadow-neu-inset p-5 sm:p-6 transition-all">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <div>
          <h3 className="text-xs uppercase tracking-wider font-semibold text-[var(--text-sub)]">
            Atmospheric Inversion Dynamics
          </h3>
          <p className="text-xs text-[var(--text-sub)] mt-0.5">PM2.5 concentration forecast (µg/m³)</p>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium">
          <span className="flex items-center gap-1.5 text-[var(--text-sub)]">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            Peak Inversion
          </span>
          <span className="flex items-center gap-1.5 text-[var(--text-sub)]">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Ventilation Window
          </span>
        </div>
      </div>

      {/* SVG Sparkline / Area Chart */}
      <div className="relative w-full overflow-hidden select-none">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible"
          onMouseLeave={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id={`gradient-${chartId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.3" />
              <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id={`stroke-${chartId}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ef4444" />
              <stop offset="40%" stopColor="#f97316" />
              <stop offset="70%" stopColor="#eab308" />
              <stop offset="100%" stopColor="#ef4444" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          <line
            x1={paddingX}
            y1={paddingY}
            x2={width - paddingX}
            y2={paddingY}
            stroke="currentColor"
            className="text-black/5 dark:text-white/5"
            strokeDasharray="4 4"
          />
          <line
            x1={paddingX}
            y1={paddingY + innerHeight / 2}
            x2={width - paddingX}
            y2={paddingY + innerHeight / 2}
            stroke="currentColor"
            className="text-black/5 dark:text-white/5"
            strokeDasharray="4 4"
          />
          <line
            x1={paddingX}
            y1={height - paddingY}
            x2={width - paddingX}
            y2={height - paddingY}
            stroke="currentColor"
            className="text-black/10 dark:text-white/10"
          />

          {/* Area fill */}
          <path d={areaD} fill={`url(#gradient-${chartId})`} />

          {/* Curve stroke */}
          <path
            d={pathD}
            fill="none"
            stroke={`url(#stroke-${chartId})`}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Interactive hover line & marker */}
          {hoverIndex !== null && activeCoord && (
            <g>
              <line
                x1={activeCoord.x}
                y1={paddingY}
                x2={activeCoord.x}
                y2={height - paddingY}
                stroke="currentColor"
                className="text-black/30 dark:text-white/30"
                strokeDasharray="2 2"
              />
              <circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                r="5"
                className="fill-white stroke-rose-500"
                strokeWidth="2"
              />
            </g>
          )}

          {/* Invisible hover triggers across data points */}
          {coords.map((c) => (
            <rect
              key={c.idx}
              x={c.x - innerWidth / points.length / 2}
              y={0}
              width={innerWidth / points.length}
              height={height}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => setHoverIndex(c.idx)}
              onTouchStart={() => setHoverIndex(c.idx)}
            />
          ))}
        </svg>

        {/* Hover inspection pill */}
        {hoverIndex !== null && activeCoord && (
          <div
            className="absolute top-2 pointer-events-none -translate-x-1/2 transform rounded-full bg-surface shadow-neu-raised px-3.5 py-1.5 text-xs transition-transform"
            style={{ left: `${(activeCoord.x / width) * 100}%` }}
          >
            <div className="font-semibold tabular-nums text-[var(--text-main)]">
              {Math.round(activeCoord.point.pm2_5)} µg/m³
              <span className="text-[var(--text-sub)] font-normal ml-1">({activeCoord.point.cpcb_category})</span>
            </div>
            <div className="text-[10px] text-[var(--text-sub)]">
              {formatDay(activeCoord.point.time)} {formatHour(activeCoord.point.time)}
            </div>
          </div>
        )}
      </div>

      {/* Time axis labels */}
      <div className="flex justify-between items-center text-[11px] text-[var(--text-sub)] mt-3 px-2">
        {coords
          .filter((_, idx) => idx % 6 === 0 || idx === coords.length - 1)
          .map((c) => (
            <div key={c.idx} className="text-center">
              <div className="font-medium text-[var(--text-main)]">{formatHour(c.point.time)}</div>
              <div className="text-[10px] text-[var(--text-dim)] uppercase">{formatDay(c.point.time)}</div>
            </div>
          ))}
      </div>
    </div>
  );
}
