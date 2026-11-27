'use client';

import React, { useState, useEffect } from 'react';
import { X, Search, Navigation as GpsIcon, Home, Flame, Car, Wind, Users } from 'lucide-react';
import { UserProfile, Language, CommuteMode, CookingFuel, HeatingMethod, HomeType } from '@/types';
import { POPULAR_INDIAN_CITIES, CityGeocodeResult } from '@/lib/open-meteo';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveProfile: (profile: UserProfile) => void;
  initialProfile: UserProfile | null;
}

export function OnboardingModal({
  isOpen,
  onClose,
  onSaveProfile,
  initialProfile,
}: OnboardingModalProps) {
  const [city, setCity] = useState(initialProfile?.city || 'Delhi');
  const [coords, setCoords] = useState(
    initialProfile?.coordinates || { lat: 28.6139, lon: 77.209 }
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CityGeocodeResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);

  const [hasKids, setHasKids] = useState(initialProfile?.household.hasKids ?? true);
  const [hasElderly, setHasElderly] = useState(initialProfile?.household.hasElderly ?? true);
  const [hasAsthmaOrHeart, setHasAsthmaOrHeart] = useState(initialProfile?.household.hasAsthmaOrHeart ?? false);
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

  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(searchQuery)}`);
        const data = await res.json();
        setSearchResults(data.results || []);
      } catch (err) {
        console.warn('Geocoding error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
        });
        setCity('My Location');
        setGpsLoading(false);
      },
      (err) => {
        console.warn('GPS location failed:', err);
        alert('Could not retrieve your location. Please select your city manually.');
        setGpsLoading(false);
      },
      { timeout: 8000 }
    );
  };

  const handleSelectCity = (c: CityGeocodeResult) => {
    setCity(c.name);
    setCoords({ lat: c.latitude, lon: c.longitude });
    setSearchQuery('');
    setSearchResults([]);
  };

  const handleSave = (e: React.FormEvent) => {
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
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div>
            <h2 id="onboarding-title" className="text-xl sm:text-2xl font-normal text-white tracking-tight">
              Household smog profile
            </h2>
            <p className="text-xs font-light text-zinc-400 mt-0.5">
              Personalize AI guidance, hourly routine, and indoor safety interventions.
            </p>
          </div>
          {initialProfile && (
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white transition-colors"
              aria-label="Close dialog"
            >
              <X className="h-4 w-4" strokeWidth={1.25} />
            </button>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-6 pt-5 text-sm">
          {/* Section 1: Location */}
          <div className="space-y-3">
            <label className="text-xs font-light text-zinc-400 flex items-center gap-1.5">
              <Home className="h-3.5 w-3.5" strokeWidth={1.25} />
              City &amp; location
            </label>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" strokeWidth={1.25} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Currently: ${city} (Search Indian city...)`}
                  className="w-full rounded-full bg-white/5 border border-white/10 pl-10 pr-4 py-2.5 text-xs sm:text-sm font-light text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-white/30"
                />
                {isSearching && (
                  <span className="absolute right-4 top-3 text-xs font-light text-zinc-400">Searching...</span>
                )}
              </div>

              <button
                type="button"
                onClick={handleUseGps}
                disabled={gpsLoading}
                className="flex items-center gap-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2.5 text-xs font-light text-zinc-200 transition-colors"
                title="Detect location using browser GPS"
              >
                <GpsIcon className={`h-3.5 w-3.5 ${gpsLoading ? 'animate-spin' : ''}`} strokeWidth={1.25} />
                <span className="hidden sm:inline">Use GPS</span>
              </button>
            </div>

            {searchResults.length > 0 && (
              <div className="rounded-[20px] bg-white/5 border border-white/10 p-2 space-y-1">
                {searchResults.map((res) => (
                  <button
                    key={`${res.id}-${res.latitude}`}
                    type="button"
                    onClick={() => handleSelectCity(res)}
                    className="w-full text-left px-3.5 py-2 rounded-xl hover:bg-white/10 text-xs text-white flex justify-between items-center"
                  >
                    <span className="font-normal">{res.name}</span>
                    <span className="font-light text-zinc-400">{res.admin1 ? `${res.admin1}, ` : ''}{res.country}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="text-[11px] font-light text-zinc-500 self-center mr-1">Quick pick:</span>
              {POPULAR_INDIAN_CITIES.slice(0, 6).map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => handleSelectCity(c)}
                  className={`rounded-full px-3 py-1 text-xs border transition-colors ${
                    city.toLowerCase() === c.name.toLowerCase()
                      ? 'bg-white/15 border-white/25 text-white font-normal'
                      : 'bg-white/[0.03] border-white/10 text-zinc-400 font-light hover:text-white'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {/* Section 2: Household Vulnerability */}
          <div className="space-y-3 pt-4 border-t border-white/10">
            <label className="text-xs font-light text-zinc-400 flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" strokeWidth={1.25} />
              Vulnerable household members
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: 'Children (<12y)', state: hasKids, setter: setHasKids },
                { label: 'Elderly (60+y)', state: hasElderly, setter: setHasElderly },
                { label: 'Asthma / Heart', state: hasAsthmaOrHeart, setter: setHasAsthmaOrHeart },
                { label: 'Pregnant', state: isPregnant, setter: setIsPregnant },
              ].map((item, idx) => (
                <button
                  key={idx}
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

          {/* Section 3: Commute Mode & Distance */}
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
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>

          {/* Section 4: Cooking & Heating */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-white/10">
            <div className="space-y-2">
              <label className="text-xs font-light text-zinc-400 flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5" strokeWidth={1.25} />
                Primary cooking fuel
              </label>
              <select
                value={cookingFuel}
                onChange={(e) => setCookingFuel(e.target.value as CookingFuel)}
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
                className="w-full rounded-full bg-[#1a1d22] border border-white/10 px-4 py-2.5 text-xs font-light text-white focus:outline-none focus:ring-2 focus:ring-white/30"
              >
                <option value="electric_blower_radiator">Electric Blower / Radiator</option>
                <option value="ac_heat">Inverter AC Heating</option>
                <option value="angithi_wood_coal">Angithi / Wood / Coal Burning</option>
                <option value="none">No Active Heating (Blankets only)</option>
              </select>
            </div>
          </div>

          {/* Section 5: Home Type, Purifier & Budget */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-4 border-t border-white/10">
            <div className="space-y-1.5">
              <label className="text-xs font-light text-zinc-400">Home type</label>
              <select
                value={homeType}
                onChange={(e) => setHomeType(e.target.value as HomeType)}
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
                  className="w-full rounded-full bg-white/5 border border-white/10 pl-8 pr-3 py-2 text-xs font-light text-white focus:outline-none tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Section 6: Language Preference */}
          <div className="space-y-2 pt-4 border-t border-white/10">
            <label className="text-xs font-light text-zinc-400">
              AI language preference
            </label>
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

          {/* Save CTA */}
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
