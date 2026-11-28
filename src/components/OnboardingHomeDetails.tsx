'use client';

import React from 'react';
import { Flame, Wind } from 'lucide-react';
import { CookingFuel, HeatingMethod, HomeType, Language } from '@/types';

interface OnboardingHomeDetailsProps {
  cookingFuel: CookingFuel;
  setCookingFuel: (fuel: CookingFuel) => void;
  heatingMethod: HeatingMethod;
  setHeatingMethod: (method: HeatingMethod) => void;
  homeType: HomeType;
  setHomeType: (home: HomeType) => void;
  ownsAirPurifier: boolean;
  setOwnsAirPurifier: (owns: boolean) => void;
  monthlyBudgetInr: number;
  setMonthlyBudgetInr: (budget: number) => void;
  preferredLanguage: Language;
  setPreferredLanguage: (lang: Language) => void;
}

/**
 * Cooking fuel, winter heating, home type, air purifier ownership, budget,
 * and AI language controls for the onboarding modal.
 */
export function OnboardingHomeDetails({
  cookingFuel,
  setCookingFuel,
  heatingMethod,
  setHeatingMethod,
  homeType,
  setHomeType,
  ownsAirPurifier,
  setOwnsAirPurifier,
  monthlyBudgetInr,
  setMonthlyBudgetInr,
  preferredLanguage,
  setPreferredLanguage,
}: OnboardingHomeDetailsProps): React.ReactElement {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/10">
        <div className="space-y-2">
          <label className="text-xs font-light text-zinc-400 flex items-center gap-1.5">
            <Flame className="h-3.5 w-3.5" strokeWidth={1.25} />
            Primary cooking fuel
          </label>
          <select
            value={cookingFuel}
            onChange={(e) => setCookingFuel(e.target.value as CookingFuel)}
            aria-label="Primary cooking fuel"
            className="w-full rounded-full bg-[#1a1d22] border border-white/10 px-4 py-2.5 text-xs font-light text-white focus:outline-none focus:ring-2 focus:ring-white/30"
          >
            <option value="lpg">LPG Cylinder</option>
            <option value="piped_gas">Piped Natural Gas (PNG)</option>
            <option value="induction_electric">Induction / Electric</option>
            <option value="chulha_biomass_kerosene">Chulha / Biomass / Kerosene</option>
          </select>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-light text-zinc-400 flex items-center gap-1.5">
            <Wind className="h-3.5 w-3.5" strokeWidth={1.25} />
            Winter heating method
          </label>
          <select
            value={heatingMethod}
            onChange={(e) => setHeatingMethod(e.target.value as HeatingMethod)}
            aria-label="Winter heating method"
            className="w-full rounded-full bg-[#1a1d22] border border-white/10 px-4 py-2.5 text-xs font-light text-white focus:outline-none focus:ring-2 focus:ring-white/30"
          >
            <option value="electric_blower_radiator">Electric Blower / Radiator</option>
            <option value="ac_heat">Inverter AC Heating</option>
            <option value="angithi_wood_coal">Angithi / Wood / Coal Burning</option>
            <option value="none">No Active Heating (Blankets only)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-4 border-t border-white/10">
        <div className="space-y-1.5">
          <label className="text-xs font-light text-zinc-400">Home type</label>
          <select
            value={homeType}
            onChange={(e) => setHomeType(e.target.value as HomeType)}
            aria-label="Home type"
            className="w-full rounded-full bg-[#1a1d22] border border-white/10 px-3 py-2 text-xs font-light text-white focus:outline-none"
          >
            <option value="apartment_highrise">High-Rise Apartment (5th+)</option>
            <option value="apartment_lowrise">Low-Rise Apartment (1-4)</option>
            <option value="independent_house">Independent House / Villa</option>
            <option value="informal_settlement">Informal / Semi-Pucca</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-light text-zinc-400">Owns air purifier?</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setOwnsAirPurifier(true)}
              className={`rounded-full py-2 text-xs text-center border transition-colors ${
                ownsAirPurifier
                  ? 'bg-white/15 border-white/25 text-white font-normal'
                  : 'bg-white/[0.03] border-white/10 text-zinc-400 font-light'
              }`}
            >
              Yes
            </button>
            <button
              type="button"
              onClick={() => setOwnsAirPurifier(false)}
              className={`rounded-full py-2 text-xs text-center border transition-colors ${
                !ownsAirPurifier
                  ? 'bg-white/15 border-white/25 text-white font-normal'
                  : 'bg-white/[0.03] border-white/10 text-zinc-400 font-light'
              }`}
            >
              No
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-light text-zinc-400">Monthly budget</label>
          <div className="relative">
            <span className="absolute left-3.5 top-2 text-xs text-zinc-500">₹</span>
            <input
              type="number"
              min={0}
              step={500}
              value={monthlyBudgetInr}
              onChange={(e) => setMonthlyBudgetInr(Number(e.target.value))}
              aria-label="Monthly budget in INR"
              className="w-full rounded-full bg-white/5 border border-white/10 pl-8 pr-3 py-2 text-xs font-light text-white focus:outline-none tabular-nums"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2 pt-4 border-t border-white/10">
        <label className="text-xs font-light text-zinc-400">AI language preference</label>
        <div className="grid grid-cols-3 gap-2">
          {[
            { code: 'en', label: 'English' },
            { code: 'hi', label: 'हिंदी (Hindi)' },
            { code: 'mr', label: 'मराठी (Marathi)' },
          ].map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setPreferredLanguage(lang.code as Language)}
              className={`rounded-full py-2 text-xs text-center border transition-colors ${
                preferredLanguage === lang.code
                  ? 'bg-white/15 border-white/25 text-white font-normal'
                  : 'bg-white/[0.03] border-white/10 text-zinc-400 font-light hover:text-white'
              }`}
            >
              {lang.label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
