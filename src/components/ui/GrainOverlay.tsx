'use client';

import React from 'react';

interface GrainOverlayProps {
  fogOpacity?: number;
  glowColor?: string;
}

export function GrainOverlay({ fogOpacity = 0.5, glowColor = 'rgba(239, 68, 68, 0.25)' }: GrainOverlayProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Dynamic ambient atmospheric fog layer */}
      <div
        className="absolute -top-[20%] -left-[10%] w-[120%] h-[120%] opacity-40 blur-[100px] transition-all duration-1000 animate-fog-drift"
        style={{
          background: `radial-gradient(circle at 40% 30%, ${glowColor} 0%, transparent 60%)`,
          opacity: fogOpacity * 0.7,
        }}
      />
      <div
        className="absolute -bottom-[20%] -right-[10%] w-[100%] h-[100%] blur-[120px] transition-all duration-1000"
        style={{
          background: `radial-gradient(circle at 70% 70%, ${glowColor} 0%, transparent 60%)`,
          opacity: fogOpacity * 0.5,
        }}
      />

      {/* Subtle organic SVG noise / film grain */}
      <svg className="fixed inset-0 h-full w-full opacity-[0.035] contrast-125 brightness-100 mix-blend-screen pointer-events-none">
        <filter id="haze-noise">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
          <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#haze-noise)" />
      </svg>
    </div>
  );
}
