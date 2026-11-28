'use client';

import React, { useState } from 'react';
import { X, Car, Users } from 'lucide-react';
import {
  UserProfile,
  Language,
  CommuteMode,
  CookingFuel,
  HeatingMethod,
  HomeType,
} from '@/types';
import { DEFAULT_CITY, DEFAULT_COORDINATES } from '@/lib/constants';
import { OnboardingLocationSection } from './OnboardingLocationSection';
import { OnboardingHomeDetails } from './OnboardingHomeDetails';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveProfile: (profile: UserProfile) => void;
  initialProfile: UserProfile | null;
}

/**
 * Modal dialog for configuring household location, vulnerable members,
 * commute habits, cooking/heating sources, and language preference.
 */
export function OnboardingModal({
  isOpen,
  onClose,
  onSaveProfile,
  initialProfile,
}: OnboardingModalProps): React.ReactElement | null {
  const [city, setCity] = useState(initialProfile?.city || DEFAULT_CITY);
  const [coords, setCoords] = useState(
    initialProfile?.coordinates || { ...DEFAULT_COORDINATES }
  );

  const [hasKids, setHasKids] = useState(initialProfile?.household.hasKids ?? true);
  const [hasElderly, setHasElderly] = useState(initialProfile?.household.hasElderly ?? true);
  const [hasAsthmaOrHeart, setHasAsthmaOrHeart] = useState(
    initialProfile?.household.hasAsthmaOrHeart ?? false
  );
  const [isPregnant, setIsPregnant] = useState(initialProfile?.household.isPregnant ?? false);
  const [count] = useState(initialProfile?.household.count ?? 4);

  const [commuteMode, setCommuteMode] = useState<CommuteMode>(
    initialProfile?.commute.mode || 'two_wheeler'
  );
  const [distanceKm, setDistanceKm] = useState(initialProfile?.commute.distanceKm ?? 12);

  const [cookingFuel, setCookingFuel] = useState<CookingFuel>(
    initialProfile?.cookingFuel || 'lpg'
  );
  const [heatingMethod, setHeatingMethod] = useState<HeatingMethod>(
    initialProfile?.heatingMethod || 'electric_blower_radiator'
  );
  const [homeType, setHomeType] = useState<HomeType>(
    initialProfile?.homeType || 'apartment_highrise'
  );
  const [ownsAirPurifier, setOwnsAirPurifier] = useState(
    initialProfile?.ownsAirPurifier ?? false
  );
  const [monthlyBudgetInr, setMonthlyBudgetInr] = useState(
    initialProfile?.monthlyBudgetInr ?? 2500
  );
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(
    initialProfile?.preferredLanguage || 'en'
  );

  const handleSave = (e: React.FormEvent): void => {
    e.preventDefault();
    const profile: UserProfile = {
      city,
      coordinates: coords,
      household: {
        hasKids,
        hasElderly,
        hasAsthmaOrHeart,
        isPregnant,
        count: Number(count) || 1,
      },
      commute: {
        mode: commuteMode,
        distanceKm: Number(distanceKm) || 0,
      },
      cookingFuel,
      heatingMethod,
      homeType,
      ownsAirPurifier,
      monthlyBudgetInr: Number(monthlyBudgetInr) || 0,
      preferredLanguage,
    };
    onSaveProfile(profile);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md overflow-y-auto animate-fadeIn"
    >
      <div className="relative w-full max-w-2xl rounded-[28px] bg-[#14161a]/95 backdrop-blur-2xl border border-white/10 p-6 sm:p-8 my-8 max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div>
            <h2
              id="onboarding-title"
              className="text-xl sm:text-2xl font-normal text-white tracking-tight"
            >
              Household smog profile
            </h2>
            <p className="text-xs font-light text-zinc-400 mt-0.5">
              Personalize AI guidance, hourly routine, and indoor safety interventions.
            </p>
          </div>
          {initialProfile && (
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white transition-colors"
              aria-label="Close dialog"
            >
              <X className="h-4 w-4" strokeWidth={1.25} />
            </button>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-6 pt-5 text-sm">
          <OnboardingLocationSection
            city={city}
            onSelectCity={(name, lat, lon) => {
              setCity(name);
              setCoords({ lat, lon });
            }}
          />

          <div className="space-y-3 pt-4 border-t border-white/10">
            <label className="text-xs font-light text-zinc-400 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" strokeWidth={1.25} />
              Vulnerable household members
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: 'Children (<12y)', state: hasKids, setter: setHasKids },
                { label: 'Elderly (60+y)', state: hasElderly, setter: setHasElderly },
                {
                  label: 'Asthma / Heart',
                  state: hasAsthmaOrHeart,
                  setter: setHasAsthmaOrHeart,
                },
                { label: 'Pregnant', state: isPregnant, setter: setIsPregnant },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => item.setter(!item.state)}
                  className={`rounded-2xl py-2.5 px-3 text-xs text-center border transition-colors ${
                    item.state
                      ? 'bg-white/15 border-white/25 text-white font-normal'
                      : 'bg-white/[0.03] border-white/10 text-zinc-400 font-light hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between">
              <label className="text-xs font-light text-zinc-400 flex items-center gap-1.5">
                <Car className="h-3.5 w-3.5" strokeWidth={1.25} />
                Daily commute
              </label>
              <span className="text-xs font-light text-zinc-400 tabular-nums">
                Distance: <span className="text-white font-normal">{distanceKm} km</span>
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'metro_train', label: 'Metro' },
                { id: 'two_wheeler', label: 'Two-Wheeler' },
                { id: 'car_cab', label: 'Carpool / Cab' },
                { id: 'bus', label: 'Bus' },
                { id: 'walk_cycle', label: 'Walk / Cycle' },
                { id: 'wfh', label: 'Work From Home' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCommuteMode(m.id as CommuteMode)}
                  className={`rounded-2xl py-2 px-2.5 text-xs text-center border transition-colors ${
                    commuteMode === m.id
                      ? 'bg-white/15 border-white/25 text-white font-normal'
                      : 'bg-white/[0.03] border-white/10 text-zinc-400 font-light hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <input
              type="range"
              min={1}
              max={60}
              value={distanceKm}
              onChange={(e) => setDistanceKm(Number(e.target.value))}
              aria-label="Daily commute distance in km"
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>

          <OnboardingHomeDetails
            cookingFuel={cookingFuel}
            setCookingFuel={setCookingFuel}
            heatingMethod={heatingMethod}
            setHeatingMethod={setHeatingMethod}
            homeType={homeType}
            setHomeType={setHomeType}
            ownsAirPurifier={ownsAirPurifier}
            setOwnsAirPurifier={setOwnsAirPurifier}
            monthlyBudgetInr={monthlyBudgetInr}
            setMonthlyBudgetInr={setMonthlyBudgetInr}
            preferredLanguage={preferredLanguage}
            setPreferredLanguage={setPreferredLanguage}
          />

          <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
            {initialProfile && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-5 py-2.5 text-xs font-light text-zinc-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="rounded-full bg-white/15 hover:bg-white/25 border border-white/20 px-6 py-2.5 text-xs font-normal text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              Save Profile &amp; Generate Plan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
