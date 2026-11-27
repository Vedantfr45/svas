'use client';

import React, { useState, useEffect } from 'react';
import { CurrentAirData, UserProfile } from '@/types';
import { getCpcbAccent } from '@/lib/aqi';
import { RefreshCw, Share2, Check } from 'lucide-react';
import { generateShareAdvisoryText, shareAdvisory } from '@/lib/share';

interface SignatureHeroProps {
  current: CurrentAirData;
  profile: UserProfile | null;
  cityName: string;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export function SignatureHero({
  current,
  profile,
  cityName,
  onRefresh,
  isRefreshing,
}: SignatureHeroProps) {
  const [currentTime, setCurrentTime] = useState<string>('');
  const [shareCopied, setShareCopied] = useState(false);
  const accent = getCpcbAccent(current.cpcb_category);

  // Keep time updated
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);

  // Time of day determination
  const hour = new Date().getHours();
  const isNight = hour < 6 || hour >= 20;
  const isMorning = hour >= 6 && hour < 11;
  const isSunset = hour >= 17 && hour < 20;

  // Smog density parameters based on PM2.5
  const pm25 = current.pm2_5;
  let hazeColor = '#38bdf8'; // Good: clear sky
  let hazeOpacityFar = 0.05;
  let hazeOpacityFore = 0.08;
  let driftDuration = '35s';

  if (pm25 <= 30) {
    hazeColor = '#38bdf8'; // Clear blue
    hazeOpacityFar = 0.06;
    hazeOpacityFore = 0.1;
    driftDuration = '35s';
  } else if (pm25 <= 60) {
    hazeColor = '#cbd5e1'; // Pale grey
    hazeOpacityFar = 0.2;
    hazeOpacityFore = 0.22;
    driftDuration = '32s';
  } else if (pm25 <= 90) {
    hazeColor = '#e2d5a3'; // Grey-yellow
    hazeOpacityFar = 0.45;
    hazeOpacityFore = 0.38;
    driftDuration = '28s';
  } else if (pm25 <= 120) {
    hazeColor = '#d4a373'; // Amber
    hazeOpacityFar = 0.7;
    hazeOpacityFore = 0.55;
    driftDuration = '24s';
  } else if (pm25 <= 250) {
    hazeColor = '#b07d62'; // Yellow-brown
    hazeOpacityFar = 0.88; // Hides far buildings heavily
    hazeOpacityFore = 0.72;
    driftDuration = '20s';
  } else {
    hazeColor = '#6f4e37'; // Dense acrid brown (Severe)
    hazeOpacityFar = 0.96; // Visibly completely hides far buildings!
    hazeOpacityFore = 0.86;
    driftDuration = '16s';
  }

  // Handle Share Advisory
  const handleShare = async () => {
    const text = generateShareAdvisoryText(
      profile?.city || cityName || 'My City',
      current,
      profile,
      profile?.preferredLanguage || 'en'
    );

    const result = await shareAdvisory({
      title: `Haze Smog Advisory: ${profile?.city || cityName}`,
      text,
    });

    if (result.copied || result.shared) {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 3000);
    }
  };

  return (
    <div id="demo-today-hero" className="space-y-4">
      {/* Main Illustrated Scene Container */}
      <div className="relative w-full rounded-[28px] overflow-hidden bg-surface shadow-neu-raised aspect-[16/9] sm:aspect-[21/9] md:aspect-[24/9] min-h-[340px] sm:min-h-[400px]">
        {/* Layer 1: Illustrated SVG Scene */}
        <svg
          viewBox="0 0 1200 500"
          className="absolute inset-0 h-full w-full object-cover select-none pointer-events-none"
          preserveAspectRatio="xMidYMid slice"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            {/* Sky Gradients based on Time of Day */}
            {isNight ? (
              <linearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0c111d" />
                <stop offset="60%" stopColor="#1a2233" />
                <stop offset="100%" stopColor="#252f44" />
              </linearGradient>
            ) : isSunset ? (
              <linearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#291a2e" />
                <stop offset="45%" stopColor="#853630" />
                <stop offset="80%" stopColor="#c26338" />
                <stop offset="100%" stopColor="#e39f5c" />
              </linearGradient>
            ) : isMorning ? (
              <linearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#3b6998" />
                <stop offset="50%" stopColor="#679ac6" />
                <stop offset="85%" stopColor="#ebba8c" />
                <stop offset="100%" stopColor="#f7d9a8" />
              </linearGradient>
            ) : (
              <linearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#4372a8" />
                <stop offset="60%" stopColor="#70a5d4" />
                <stop offset="100%" stopColor="#a8cde8" />
              </linearGradient>
            )}

            {/* Sun / Moon Glow */}
            <radialGradient id="celestialGlow" cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor={isNight ? '#f8fafc' : isSunset ? '#ff7e39' : '#fef08a'}
                stopOpacity="1"
              />
              <stop
                offset="50%"
                stopColor={isNight ? '#cbd5e1' : isSunset ? '#ea580c' : '#fde047'}
                stopOpacity="0.7"
              />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>

            {/* Smog Haze Gradient Band */}
            <linearGradient id="hazeLinear" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={hazeColor} stopOpacity="0.1" />
              <stop offset="40%" stopColor={hazeColor} stopOpacity="0.75" />
              <stop offset="85%" stopColor={hazeColor} stopOpacity="0.95" />
              <stop offset="100%" stopColor={hazeColor} stopOpacity="0.9" />
            </linearGradient>

            <linearGradient id="hazeDriftGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={hazeColor} stopOpacity="0.5" />
              <stop offset="30%" stopColor={hazeColor} stopOpacity="0.9" />
              <stop offset="70%" stopColor={hazeColor} stopOpacity="0.6" />
              <stop offset="100%" stopColor={hazeColor} stopOpacity="0.95" />
            </linearGradient>
          </defs>

          {/* 1. Sky Canvas */}
          <rect width="100%" height="100%" fill="url(#skyGrad)" />

          {/* 2. Celestial Body: Sun or Moon */}
          {isNight ? (
            <g transform="translate(980, 80)">
              {/* Stars */}
              <circle cx="-300" cy="30" r="1.5" fill="#ffffff" opacity="0.7" />
              <circle cx="-180" cy="90" r="1.2" fill="#ffffff" opacity="0.6" />
              <circle cx="-420" cy="50" r="2" fill="#ffffff" opacity="0.8" />
              <circle cx="-600" cy="40" r="1.5" fill="#ffffff" opacity="0.5" />
              {/* Crescent Moon */}
              <circle cx="0" cy="0" r="32" fill="url(#celestialGlow)" opacity="0.4" />
              <path
                d="M10 -22 A 26 26 0 1 0 10 22 A 20 20 0 1 1 10 -22 Z"
                fill="#f8fafc"
              />
            </g>
          ) : (
            <g transform={`translate(${isSunset ? 920 : 850}, ${isSunset ? 140 : 90})`}>
              <circle cx="0" cy="0" r="80" fill="url(#celestialGlow)" opacity="0.8" />
              <circle cx="0" cy="0" r="32" fill={isSunset ? '#ff7849' : '#fffbeb'} />
            </g>
          )}

          {/* 3. Far Buildings Layer (Distant Skyline - Visibly hidden when smog is severe!) */}
          <g id="far-skyline" opacity={Math.max(0.04, 1 - hazeOpacityFar * 1.1)}>
            {/* Monument Dome / India Gate Silhouette */}
            <path
              d="M 540 330 L 540 280 L 555 280 L 555 240 L 575 220 L 595 240 L 595 280 L 610 280 L 610 330 Z"
              fill={isNight ? '#161c2b' : '#334155'}
            />
            {/* Transmission Tower */}
            <path
              d="M 230 330 L 245 190 L 250 190 L 265 330 Z M 240 240 L 255 240 M 235 285 L 260 285"
              stroke={isNight ? '#1c2438' : '#475569'}
              strokeWidth="2"
              fill="none"
            />
            {/* Far skyscraper blocks */}
            <rect x="80" y="240" width="45" height="120" fill={isNight ? '#141a29' : '#3f4c63'} />
            <rect x="135" y="210" width="55" height="150" fill={isNight ? '#171e2e' : '#4b5973'} />
            <rect x="310" y="225" width="60" height="135" fill={isNight ? '#141a29' : '#414f68'} />
            <rect x="380" y="255" width="48" height="105" fill={isNight ? '#171e2e' : '#4b5973'} />
            <rect x="660" y="200" width="65" height="160" fill={isNight ? '#171e2e' : '#4a5871'} />
            <rect x="735" y="235" width="50" height="125" fill={isNight ? '#141a29' : '#3d4a61'} />
            <rect x="830" y="215" width="70" height="145" fill={isNight ? '#171e2e' : '#495770'} />
            <rect x="910" y="250" width="45" height="110" fill={isNight ? '#141a29' : '#3e4b63'} />
            <rect x="1000" y="220" width="80" height="140" fill={isNight ? '#171e2e' : '#47556e'} />
          </g>

          {/* 4. Mid Smog Blanket (Obscuring Far Horizon) */}
          <rect
            x="0"
            y="180"
            width="1200"
            height="180"
            fill="url(#hazeLinear)"
            opacity={hazeOpacityFar}
          />

          {/* 5. Mid-Distance Buildings Layer (Apartments, Offices, Water Tanks, Lit Windows) */}
          <g id="mid-buildings">
            {/* Block 1 */}
            <rect x="30" y="260" width="85" height="180" fill={isNight ? '#1b2234' : '#52627e'} />
            {/* Lit Windows */}
            <g fill={isNight ? '#fef08a' : '#fffbeb'} opacity={isNight ? '0.85' : '0.5'}>
              <rect x="42" y="275" width="10" height="12" />
              <rect x="62" y="275" width="10" height="12" />
              <rect x="82" y="275" width="10" height="12" />
              <rect x="42" y="300" width="10" height="12" />
              <rect x="82" y="300" width="10" height="12" />
              <rect x="62" y="325" width="10" height="12" />
            </g>

            {/* Block 2 (Tall Office Tower with Antenna) */}
            <rect x="170" y="220" width="95" height="220" fill={isNight ? '#20293d' : '#5a6b89'} />
            <line x1="217" y1="220" x2="217" y2="185" stroke={isNight ? '#20293d' : '#5a6b89'} strokeWidth="3" />
            <circle cx="217" cy="183" r="2.5" fill="#ef4444" />
            {/* Lit Windows */}
            <g fill={isNight ? '#bae6fd' : '#f8fafc'} opacity={isNight ? '0.85' : '0.6'}>
              <rect x="185" y="240" width="12" height="14" />
              <rect x="210" y="240" width="12" height="14" />
              <rect x="235" y="240" width="12" height="14" />
              <rect x="185" y="265" width="12" height="14" />
              <rect x="235" y="265" width="12" height="14" />
              <rect x="185" y="290" width="12" height="14" />
              <rect x="210" y="290" width="12" height="14" />
            </g>

            {/* Block 3 with Rooftop Water Tank */}
            <rect x="290" y="270" width="110" height="170" fill={isNight ? '#192031' : '#4f5e7a'} />
            <ellipse cx="320" cy="265" rx="14" ry="7" fill={isNight ? '#121724' : '#3c475d'} />
            <rect x="306" y="265" width="28" height="12" fill={isNight ? '#121724' : '#3c475d'} />
            {/* Windows */}
            <g fill={isNight ? '#fef08a' : '#fef9c3'} opacity={isNight ? '0.75' : '0.4'}>
              <rect x="305" y="290" width="14" height="10" />
              <rect x="330" y="290" width="14" height="10" />
              <rect x="365" y="290" width="14" height="10" />
              <rect x="305" y="315" width="14" height="10" />
              <rect x="365" y="315" width="14" height="10" />
            </g>

            {/* Block 4: Centre Modern Stepped Complex */}
            <path
              d="M 450 380 L 450 250 L 510 250 L 510 230 L 570 230 L 570 380 Z"
              fill={isNight ? '#222b40' : '#5e7090'}
            />
            {/* Centre Windows */}
            <g fill={isNight ? '#fed7aa' : '#ffffff'} opacity={isNight ? '0.9' : '0.6'}>
              <rect x="525" y="245" width="14" height="14" />
              <rect x="545" y="245" width="14" height="14" />
              <rect x="465" y="270" width="14" height="14" />
              <rect x="490" y="270" width="14" height="14" />
              <rect x="525" y="270" width="14" height="14" />
              <rect x="465" y="300" width="14" height="14" />
              <rect x="545" y="300" width="14" height="14" />
            </g>

            {/* Block 5 */}
            <rect x="630" y="260" width="120" height="180" fill={isNight ? '#1b2335' : '#51617c'} />
            <g fill={isNight ? '#fef08a' : '#fffbeb'} opacity={isNight ? '0.8' : '0.5'}>
              <rect x="645" y="280" width="12" height="12" />
              <rect x="670" y="280" width="12" height="12" />
              <rect x="715" y="280" width="12" height="12" />
              <rect x="670" y="310" width="12" height="12" />
              <rect x="695" y="310" width="12" height="12" />
            </g>

            {/* Block 6: Corporate Tower with Diagonal Bracing */}
            <rect x="790" y="210" width="105" height="230" fill={isNight ? '#232d43' : '#617496'} />
            <g fill={isNight ? '#bae6fd' : '#ffffff'} opacity={isNight ? '0.85' : '0.6'}>
              <rect x="805" y="225" width="18" height="14" />
              <rect x="835" y="225" width="18" height="14" />
              <rect x="865" y="225" width="18" height="14" />
              <rect x="805" y="250" width="18" height="14" />
              <rect x="835" y="250" width="18" height="14" />
              <rect x="865" y="250" width="18" height="14" />
              <rect x="835" y="280" width="18" height="14" />
              <rect x="865" y="280" width="18" height="14" />
            </g>

            {/* Block 7 */}
            <rect x="940" y="250" width="100" height="190" fill={isNight ? '#1d2537' : '#546581'} />
            <g fill={isNight ? '#fef08a' : '#fffbeb'} opacity={isNight ? '0.8' : '0.5'}>
              <rect x="960" y="270" width="14" height="12" />
              <rect x="985" y="270" width="14" height="12" />
              <rect x="1010" y="270" width="14" height="12" />
              <rect x="960" y="300" width="14" height="12" />
              <rect x="1010" y="300" width="14" height="12" />
            </g>

            {/* Block 8 */}
            <rect x="1070" y="235" width="110" height="205" fill={isNight ? '#192031' : '#4c5b76'} />
          </g>

          {/* 6. Dynamic Drifting Smog / Haze Layer (Fore) */}
          <g
            className="animate-haze-drift"
            style={{ animationDuration: driftDuration }}
            opacity={hazeOpacityFore}
          >
            <rect x="-100" y="160" width="1400" height="260" fill="url(#hazeDriftGrad)" />
            {/* Multiple drifting fog wave ellipses */}
            <ellipse cx="250" cy="300" rx="400" ry="110" fill={hazeColor} opacity="0.65" />
            <ellipse cx="800" cy="310" rx="550" ry="120" fill={hazeColor} opacity="0.75" />
            <ellipse cx="500" cy="340" rx="600" ry="90" fill={hazeColor} opacity="0.6" />
          </g>

          {/* 7. Foreground Street Level (Road, Trees, Streetlights, People) */}
          <g id="foreground">
            {/* Road Base */}
            <rect x="0" y="420" width="1200" height="80" fill={isNight ? '#0b0f17' : '#2d3748'} />
            {/* Road Markings / Dashes */}
            <line
              x1="0"
              y1="460"
              x2="1200"
              y2="460"
              stroke="#cbd5e1"
              strokeWidth="3"
              strokeDasharray="40 30"
              opacity="0.6"
            />
            {/* Sidewalk border */}
            <line x1="0" y1="420" x2="1200" y2="420" stroke="#718096" strokeWidth="4" />

            {/* Streetlights */}
            <g stroke={isNight ? '#334155' : '#718096'} strokeWidth="2.5" fill="none">
              <path d="M 120 420 L 120 370 Q 120 355 135 355" />
              <circle cx="135" cy="358" r="4" fill={isNight ? '#fef08a' : '#e2e8f0'} />
              <path d="M 500 420 L 500 370 Q 500 355 515 355" />
              <circle cx="515" cy="358" r="4" fill={isNight ? '#fef08a' : '#e2e8f0'} />
              <path d="M 880 420 L 880 370 Q 880 355 895 355" />
              <circle cx="895" cy="358" r="4" fill={isNight ? '#fef08a' : '#e2e8f0'} />
            </g>

            {/* Trees & Foliage Silhouettes */}
            <g fill={isNight ? '#091312' : '#22382b'}>
              {/* Tree 1 */}
              <circle cx="20" cy="395" r="28" />
              <circle cx="45" cy="405" r="22" />
              <rect x="18" y="410" width="6" height="15" fill="#2d3748" />

              {/* Tree 2 */}
              <ellipse cx="270" cy="400" rx="24" ry="26" />
              <ellipse cx="290" cy="405" rx="18" ry="20" />
              <rect x="278" y="410" width="5" height="14" fill="#2d3748" />

              {/* Tree 3 */}
              <ellipse cx="610" cy="398" rx="26" ry="28" />
              <ellipse cx="632" cy="404" rx="20" ry="22" />
              <rect x="618" y="412" width="6" height="12" fill="#2d3748" />

              {/* Tree 4 */}
              <circle cx="760" cy="402" r="24" />
              <rect x="758" y="412" width="5" height="12" fill="#2d3748" />

              {/* Tree 5 */}
              <circle cx="1040" cy="398" r="30" />
              <circle cx="1065" cy="405" r="22" />
              <rect x="1048" y="412" width="6" height="12" fill="#2d3748" />
            </g>

            {/* Small Flat-Illustration People Walking on Sidewalk */}
            {/* Person 1 (Wearing Mask, walking right) */}
            <g transform="translate(390, 395)" fill={isNight ? '#e2e8f0' : '#1e293b'}>
              <circle cx="0" cy="0" r="4" />
              <path d="M-3 5 L3 5 L2 18 L-2 18 Z" />
              <line x1="-1" y1="18" x2="-3" y2="28" stroke="currentColor" strokeWidth="2" />
              <line x1="1" y1="18" x2="3" y2="28" stroke="currentColor" strokeWidth="2" />
              {/* Mask dot */}
              <circle cx="2" cy="1" r="1.5" fill="#38bdf8" />
            </g>

            {/* Person 2 (With Backpack, walking left) */}
            <g transform="translate(710, 396)" fill={isNight ? '#cbd5e1' : '#334155'}>
              <circle cx="0" cy="0" r="4" />
              <rect x="-4" y="5" width="4" height="8" rx="1" fill="#f97316" /> {/* Backpack */}
              <path d="M-2 5 L4 5 L3 17 L-1 17 Z" />
              <line x1="0" y1="17" x2="-2" y2="27" stroke="currentColor" strokeWidth="2" />
              <line x1="2" y1="17" x2="4" y2="27" stroke="currentColor" strokeWidth="2" />
            </g>

            {/* Person 3 (Commuter on Bicycle) */}
            <g transform="translate(830, 422)" stroke={isNight ? '#94a3b8' : '#475569'} strokeWidth="1.8" fill="none">
              <circle cx="-12" cy="8" r="6" />
              <circle cx="12" cy="8" r="6" />
              <path d="M -12 8 L 0 8 L 8 0 L -4 0 L -12 8 Z" />
              <line x1="0" y1="8" x2="6" y2="-4" />
              {/* Cyclist body */}
              <circle cx="4" cy="-10" r="3.5" fill="currentColor" stroke="none" />
              <path d="M 4 -7 L 2 0 L 0 4" strokeWidth="2" />
            </g>
          </g>
        </svg>

        {/* Layer 2: Overlaid Neumorphic Pills Inside the Scene */}
        <div className="absolute inset-0 p-4 sm:p-6 flex flex-col justify-between pointer-events-none">
          {/* Top Bar: Left Info Pill & Right Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
            {/* Top-Left Pill: "122 µg/m³ · Very Poor" + Current Time */}
            <div className="flex items-center gap-2.5 rounded-full bg-surface/90 px-4 py-2 shadow-neu-raised text-xs font-medium text-[var(--text-main)] backdrop-blur-none transition-all">
              <span
                className="h-2.5 w-2.5 rounded-full animate-subtle-pulse shrink-0"
                style={{
                  backgroundColor: accent.hex,
                  boxShadow: `0 0 10px ${accent.glow}`,
                }}
              />
              <span className="font-semibold tabular-nums text-sm">
                {Math.round(current.pm2_5)} µg/m³
              </span>
              <span className="text-[var(--text-sub)]">·</span>
              <span className="font-medium" style={{ color: accent.hex }}>
                {current.cpcb_category}
              </span>
              {currentTime && (
                <>
                  <span className="text-[var(--text-sub)]">·</span>
                  <span className="text-[var(--text-sub)] tabular-nums">{currentTime}</span>
                </>
              )}
            </div>

            {/* Top-Right Buttons: Refresh & Share Advisory */}
            <div className="flex items-center gap-2">
              {/* Refresh Button */}
              <button
                onClick={onRefresh}
                disabled={isRefreshing}
                className="flex items-center gap-1.5 rounded-full bg-surface/90 px-3.5 py-2 text-xs font-medium text-[var(--text-main)] shadow-neu-raised hover:shadow-neu-raised-hover active:shadow-neu-inset transition-all disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
                aria-label="Refresh live smog readings"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[var(--text-sub)] ${
                    isRefreshing ? 'animate-spin' : ''
                  }`}
                />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              {/* Share Advisory Button (Step 5 target for demo tour!) */}
              <button
                id="demo-share-btn"
                onClick={handleShare}
                className="flex items-center gap-1.5 rounded-full bg-surface/90 px-4 py-2 text-xs font-medium text-[var(--text-main)] shadow-neu-raised hover:shadow-neu-raised-hover active:shadow-neu-inset transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
                aria-label="Share WhatsApp-ready smog advisory"
              >
                {shareCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-400 font-semibold">Copied Advisory!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5 text-[var(--text-sub)]" />
                    <span>Share Advisory</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Bottom Floating Stats Pill inside scene */}
          <div className="flex items-center justify-between text-xs text-white/90 drop-shadow-md">
            <span className="bg-black/40 px-3 py-1 rounded-full text-[11px] font-medium backdrop-blur-sm">
              WHO Guideline Limit: 15 µg/m³ · Exposure is {Math.round((current.pm2_5 / 15) * 10) / 10}x limit
            </span>
            <span className="bg-black/40 px-3 py-1 rounded-full text-[11px] font-medium backdrop-blur-sm hidden sm:inline">
              US AQI: {current.us_aqi} ({current.us_category})
            </span>
          </div>
        </div>
      </div>

      {/* Layer 3: CPCB Haze Colours Legend Row */}
      <div
        className="rounded-[20px] bg-surface shadow-neu-raised-sm p-3.5 sm:p-4 text-xs"
        aria-label="Haze Color Scale by CPCB Category"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <span className="text-[11px] font-semibold text-[var(--text-sub)] uppercase tracking-wider shrink-0">
            Smog Haze Scale (CPCB)
          </span>

          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-3 sm:gap-4">
            {/* Good */}
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#38bdf8] shrink-0" />
              <span className="text-[11px] text-[var(--text-sub)]">Good (&le;30)</span>
            </div>

            {/* Satisfactory */}
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#cbd5e1] shrink-0" />
              <span className="text-[11px] text-[var(--text-sub)]">Satisfactory (31–60)</span>
            </div>

            {/* Moderate */}
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#e2d5a3] shrink-0" />
              <span className="text-[11px] text-[var(--text-sub)]">Moderate (61–90)</span>
            </div>

            {/* Poor */}
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#d4a373] shrink-0" />
              <span className="text-[11px] text-[var(--text-sub)]">Poor (91–120)</span>
            </div>

            {/* Very Poor */}
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#b07d62] shrink-0" />
              <span className="text-[11px] text-[var(--text-sub)]">Very Poor (121–250)</span>
            </div>

            {/* Severe */}
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#6f4e37] shrink-0" />
              <span className="text-[11px] text-[var(--text-sub)] font-semibold text-[var(--text-main)]">
                Severe (250+)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
