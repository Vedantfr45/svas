'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { ActiveTab } from '../Navigation';
import { Sparkles, ArrowRight, ArrowLeft, X, Check } from 'lucide-react';

export interface TourStep {
  title: string;
  tab: ActiveTab;
  targetId: string;
  sentence: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    title: 'Today Smog Sky',
    tab: 'today',
    targetId: 'demo-today-hero',
    sentence: 'Live procedural smog sky and 48-hour forecast wave adapting dynamically to real-time PM2.5.',
  },
  {
    title: 'Household Health Alert',
    tab: 'today',
    targetId: 'demo-household-alert',
    sentence: 'AI-tailored vulnerability warnings computed specifically for children, elderly, and respiratory patients in your home.',
  },
  {
    title: 'What-If Smog Simulator',
    tab: 'simulator',
    targetId: 'demo-what-if',
    sentence: 'Interactive dose simulator showing how N95 masks, metro commutes, and Corsi-Rosenthal box fans cut inhaled PM2.5.',
  },
  {
    title: 'Ask SVAS AI Assistant',
    tab: 'ask',
    targetId: 'demo-ask-chat',
    sentence: 'Gemini-powered bilingual advisor grounded in your family profile and live 48-hour atmospheric forecasts.',
  },
  {
    title: 'Share Community Advisory',
    tab: 'today',
    targetId: 'demo-share-btn',
    sentence: 'One-tap WhatsApp-ready community advisory in your language with localized smog warnings and precautions.',
  },
];

interface DemoTourModalProps {
  isOpen: boolean;
  currentStepIndex: number;
  onNext: () => void;
  onPrev: () => void;
  onClose: () => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function DemoTourModal({
  isOpen,
  currentStepIndex,
  onNext,
  onPrev,
  onClose,
}: DemoTourModalProps) {
  const currentStep = TOUR_STEPS[currentStepIndex];
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);

  const measureTarget = useCallback(() => {
    if (!isOpen || !currentStep) {
      setTargetRect(null);
      return;
    }
    const el = document.getElementById(currentStep.targetId);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const pad = 6;
    setTargetRect({
      top: r.top - pad,
      left: r.left - pad,
      width: r.width + pad * 2,
      height: r.height + pad * 2,
    });
  }, [isOpen, currentStep]);

  useEffect(() => {
    if (!isOpen || !currentStep) return;

    let rafId = 0;
    let stopAt = 0;

    const track = () => {
      measureTarget();
      if (performance.now() < stopAt) {
        rafId = requestAnimationFrame(track);
      }
    };

    const timer = setTimeout(() => {
      const el = document.getElementById(currentStep.targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      stopAt = performance.now() + 650;
      track();
    }, 80);

    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      clearTimeout(timer);
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [isOpen, currentStepIndex, currentStep, measureTarget]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        onNext();
      } else if (e.key === 'ArrowLeft' && currentStepIndex > 0) {
        onPrev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentStepIndex, onNext, onPrev, onClose]);

  if (!isOpen || !currentStep) return null;

  const isLast = currentStepIndex === TOUR_STEPS.length - 1;

  // Smartly position tour card below or above spotlighted element
  const cardStyle: React.CSSProperties = targetRect
    ? (() => {
        const spaceBelow = window.innerHeight - (targetRect.top + targetRect.height);
        const spaceAbove = targetRect.top;
        const preferBelow = spaceBelow >= 220 || spaceBelow >= spaceAbove;
        const top = preferBelow
          ? Math.min(window.innerHeight - 235, Math.max(16, targetRect.top + targetRect.height + 14))
          : Math.max(16, targetRect.top - 225);
        const left = Math.min(
          Math.max(16, targetRect.left),
          Math.max(16, window.innerWidth - 420)
        );
        return { position: 'fixed', top, left, zIndex: 60 };
      })()
    : {};

  // Clamp 4-sided mask coordinates to viewport
  const maskTop = targetRect ? Math.max(0, targetRect.top) : 0;
  const maskLeft = targetRect ? Math.max(0, targetRect.left) : 0;
  const maskBottom = targetRect ? Math.max(0, targetRect.top + targetRect.height) : 0;
  const maskRight = targetRect ? Math.max(0, targetRect.left + targetRect.width) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Demo Spotlight Walkthrough"
      className="fixed inset-0 z-50 pointer-events-auto"
    >
      {/* 4-Sided Mask: dims + blurs ONLY the area OUTSIDE the highlighted target */}
      {targetRect ? (
        <>
          {/* Top */}
          <div
            aria-hidden="true"
            className="fixed left-0 right-0 top-0 bg-[#080d16]/70 backdrop-blur-[3px] pointer-events-auto"
            style={{ height: maskTop }}
          />
          {/* Bottom */}
          <div
            aria-hidden="true"
            className="fixed left-0 right-0 bottom-0 bg-[#080d16]/70 backdrop-blur-[3px] pointer-events-auto"
            style={{ top: maskBottom }}
          />
          {/* Left */}
          <div
            aria-hidden="true"
            className="fixed left-0 bg-[#080d16]/70 backdrop-blur-[3px] pointer-events-auto"
            style={{ top: maskTop, height: Math.max(0, maskBottom - maskTop), width: maskLeft }}
          />
          {/* Right */}
          <div
            aria-hidden="true"
            className="fixed right-0 bg-[#080d16]/70 backdrop-blur-[3px] pointer-events-auto"
            style={{ top: maskTop, height: Math.max(0, maskBottom - maskTop), left: maskRight }}
          />
          {/* Crisp Spotlight Ring (target inside stays 100% sharp) */}
          <div
            aria-hidden="true"
            className="fixed pointer-events-none rounded-[26px] border-2 border-emerald-400/85"
            style={{
              top: targetRect.top,
              left: targetRect.left,
              width: targetRect.width,
              height: targetRect.height,
              boxShadow: '0 0 24px rgba(52, 211, 153, 0.35)',
            }}
          />
        </>
      ) : (
        <div
          aria-hidden="true"
          className="fixed inset-0 bg-[#080d16]/70 backdrop-blur-[3px]"
        />
      )}

      {/* Floating Tour Card */}
      <div
        style={cardStyle}
        className={`${
          targetRect ? 'w-[calc(100vw-32px)] max-w-md' : 'fixed bottom-6 left-1/2 -translate-x-1/2 w-[calc(100vw-32px)] max-w-md'
        } rounded-[24px] bg-[#101c2d]/95 backdrop-blur-xl border border-white/[0.15] p-5 sm:p-6 space-y-4 shadow-2xl`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-light text-zinc-400">
            <Sparkles className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.25} />
            <span>
              Demo guide · Step {currentStepIndex + 1} of {TOUR_STEPS.length}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white transition-colors"
            aria-label="Close demo tour"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.25} />
          </button>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-lg font-normal text-white tracking-tight">
            {currentStep.title}
          </h3>
          <p className="text-sm font-light text-zinc-300 leading-relaxed">
            {currentStep.sentence}
          </p>
        </div>

        <div className="flex items-center gap-1.5 py-1">
          {TOUR_STEPS.map((_, idx) => (
            <span
              key={idx}
              className={`h-1 rounded-full transition-all ${
                idx === currentStepIndex
                  ? 'w-6 bg-emerald-400'
                  : idx < currentStepIndex
                  ? 'w-2 bg-white/40'
                  : 'w-2 bg-white/15'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-light text-zinc-400 hover:text-white transition-colors px-2 py-1"
          >
            Skip
          </button>

          <div className="flex items-center gap-2">
            {currentStepIndex > 0 && (
              <button
                type="button"
                onClick={onPrev}
                className="flex items-center gap-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-1.5 text-xs font-light text-zinc-200 transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.25} />
                <span>Back</span>
              </button>
            )}

            <button
              type="button"
              onClick={onNext}
              className="flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 px-4 py-1.5 text-xs font-normal text-white transition-colors"
            >
              <span>{isLast ? 'Finish' : 'Next'}</span>
              {isLast ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.25} />
              ) : (
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.25} />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
