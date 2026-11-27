'use client';

import React, { useEffect, useRef } from 'react';

interface SmogSkyCanvasProps {
  pm25: number;
}

interface CloudPuff {
  x: number;
  y: number;
  rx: number;
  ry: number;
  speed: number;
  alpha: number;
  layer: number;
}

function getGreySmogParams(pm25: number) {
  if (pm25 <= 30) {
    // Good: crisp blue sky, minimal light mist
    return {
      sunAlpha: 0.92,
      sunGlowAlpha: 0.42,
      smogRgb: '215, 226, 238',
      smogDensity: 0.08,
      veilAlpha: 0.0,
    };
  }
  if (pm25 <= 60) {
    // Satisfactory: faint cool grey haze
    return {
      sunAlpha: 0.75,
      sunGlowAlpha: 0.34,
      smogRgb: '198, 206, 216',
      smogDensity: 0.22,
      veilAlpha: 0.1,
    };
  }
  if (pm25 <= 90) {
    // Moderate: light grey haze
    return {
      sunAlpha: 0.56,
      sunGlowAlpha: 0.26,
      smogRgb: '182, 189, 198',
      smogDensity: 0.4,
      veilAlpha: 0.24,
    };
  }
  if (pm25 <= 150) {
    // Poor: noticeable grey smog layer
    return {
      sunAlpha: 0.38,
      sunGlowAlpha: 0.2,
      smogRgb: '162, 168, 176',
      smogDensity: 0.6,
      veilAlpha: 0.42,
    };
  }
  if (pm25 <= 250) {
    // Very Poor: thick ash-grey smog, dim pale sun disc
    return {
      sunAlpha: 0.24,
      sunGlowAlpha: 0.14,
      smogRgb: '138, 143, 150',
      smogDensity: 0.78,
      veilAlpha: 0.62,
    };
  }
  // Severe: dense ash-grey choked sky, blue faded behind thick smog
  return {
    sunAlpha: 0.14,
    sunGlowAlpha: 0.09,
    smogRgb: '114, 119, 126',
    smogDensity: 0.92,
    veilAlpha: 0.78,
  };
}

export function SmogSkyCanvas({ pm25 }: SmogSkyCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const smog = getGreySmogParams(pm25);

    let width = canvas.clientWidth || 1200;
    let height = canvas.clientHeight || 345;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!canvas) return;
      width = canvas.clientWidth || 1200;
      height = canvas.clientHeight || 345;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    // Seed procedural grey fog/cloud puffs across 3 depth layers
    const puffs: CloudPuff[] = [];
    const puffCount = Math.round(16 + smog.smogDensity * 20);
    for (let i = 0; i < puffCount; i++) {
      const layer = i % 3;
      puffs.push({
        x: (i / puffCount) * (width + 440) - 220,
        y: height * (0.14 + ((i * 37) % 76) / 100),
        rx: 200 + ((i * 53) % 260),
        ry: 55 + ((i * 29) % 70),
        speed: (0.09 + layer * 0.06) * (pm25 > 180 ? 0.65 : 1),
        alpha: (0.1 + layer * 0.06) * smog.smogDensity,
        layer,
      });
    }

    let animId = 0;

    const drawFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      // 1. Base BLUE sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, '#0d2647');
      skyGrad.addColorStop(0.55, '#173c68');
      skyGrad.addColorStop(1, '#224f80');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Pale sun disc & glow behind the smog
      const sunX = width * 0.56;
      const sunY = height * 0.28;
      const glowRadius = Math.min(width, height) * 0.6;

      const sunHalo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, glowRadius);
      sunHalo.addColorStop(0, `rgba(241, 245, 249, ${smog.sunGlowAlpha})`);
      sunHalo.addColorStop(0.3, `rgba(203, 213, 225, ${smog.sunGlowAlpha * 0.45})`);
      sunHalo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sunHalo;
      ctx.fillRect(0, 0, width, height);

      ctx.beginPath();
      ctx.arc(sunX, sunY, 20, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(248, 250, 252, ${smog.sunAlpha})`;
      ctx.fill();

      // 3. Grey smog veil fading the blue sky as PM2.5 rises
      if (smog.veilAlpha > 0) {
        const veilGrad = ctx.createLinearGradient(0, 0, 0, height);
        veilGrad.addColorStop(0, `rgba(${smog.smogRgb}, ${smog.veilAlpha * 0.72})`);
        veilGrad.addColorStop(0.55, `rgba(${smog.smogRgb}, ${smog.veilAlpha * 0.88})`);
        veilGrad.addColorStop(1, `rgba(${smog.smogRgb}, ${smog.veilAlpha})`);
        ctx.fillStyle = veilGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // 4. Drifting grey smog cloud layers
      for (const puff of puffs) {
        if (animate) {
          puff.x += puff.speed;
          if (puff.x - puff.rx > width) {
            puff.x = -puff.rx;
          }
        }

        ctx.save();
        ctx.translate(puff.x, puff.y);
        ctx.scale(1, puff.ry / puff.rx);
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, puff.rx);
        grad.addColorStop(0, `rgba(${smog.smogRgb}, ${puff.alpha})`);
        grad.addColorStop(0.55, `rgba(${smog.smogRgb}, ${puff.alpha * 0.5})`);
        grad.addColorStop(1, `rgba(${smog.smogRgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, puff.rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 5. Soft dark atmospheric scrim for crisp white text contrast (WCAG AA)
      const contrastScrim = ctx.createLinearGradient(0, 0, 0, height);
      contrastScrim.addColorStop(0, 'rgba(11, 20, 34, 0.36)');
      contrastScrim.addColorStop(0.5, 'rgba(14, 20, 28, 0.28)');
      contrastScrim.addColorStop(1, 'rgba(14, 20, 28, 0.68)');
      ctx.fillStyle = contrastScrim;
      ctx.fillRect(0, 0, width, height);

      if (animate) {
        animId = requestAnimationFrame(() => drawFrame(true));
      }
    };

    drawFrame(!prefersReducedMotion);

    return () => {
      observer.disconnect();
      if (animId) cancelAnimationFrame(animId);
    };
  }, [pm25]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 h-full w-full pointer-events-none select-none"
    />
  );
}
