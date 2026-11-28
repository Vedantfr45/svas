'use client';

import React, { useState, useEffect } from 'react';
import { Search, Navigation as GpsIcon, Home } from 'lucide-react';
import { POPULAR_INDIAN_CITIES, CityGeocodeResult } from '@/lib/open-meteo';
import { logger } from '@/lib/logger';

interface OnboardingLocationSectionProps {
  city: string;
  onSelectCity: (city: string, lat: number, lon: number) => void;
}

/**
 * City search, GPS geolocation, and quick-pick city chips for the onboarding modal.
 */
export function OnboardingLocationSection({
  city,
  onSelectCity,
}: OnboardingLocationSectionProps): React.ReactElement {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CityGeocodeResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);

  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(() => {
      setIsSearching(true);
      fetch(`/api/geocode?q=${encodeURIComponent(searchQuery)}`)
        .then((res) => res.json() as Promise<{ results?: CityGeocodeResult[] }>)
        .then((data) => setSearchResults(data.results || []))
        .catch((err: unknown) => logger.warn('Onboarding', 'Geocoding error', err))
        .finally(() => setIsSearching(false));
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleUseGps = (): void => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onSelectCity(
          'My Location',
          Number(pos.coords.latitude.toFixed(4)),
          Number(pos.coords.longitude.toFixed(4))
        );
        setGpsLoading(false);
      },
      (err) => {
        logger.warn('Onboarding', 'GPS location failed', err);
        alert('Could not retrieve your location. Please select your city manually.');
        setGpsLoading(false);
      },
      { timeout: 8000 }
    );
  };

  const handlePick = (c: CityGeocodeResult): void => {
    onSelectCity(c.name, c.latitude, c.longitude);
    setSearchQuery('');
    setSearchResults([]);
  };

  return (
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
            aria-label="Search city"
            className="w-full rounded-full bg-white/5 border border-white/10 pl-10 pr-4 py-2.5 text-xs sm:text-sm font-light text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-white/30"
          />
          {isSearching && (
            <span className="absolute right-4 top-3 text-xs font-light text-zinc-400">
              Searching...
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleUseGps}
          disabled={gpsLoading}
          className="flex items-center gap-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2.5 text-xs font-light text-zinc-200 transition-colors"
          title="Detect location using browser GPS"
        >
          <GpsIcon
            className={`h-3.5 w-3.5 ${gpsLoading ? 'animate-spin' : ''}`}
            strokeWidth={1.25}
          />
          <span className="hidden sm:inline">Use GPS</span>
        </button>
      </div>

      {searchResults.length > 0 && (
        <div className="rounded-[20px] bg-white/5 border border-white/10 p-2 space-y-1">
          {searchResults.map((res) => (
            <button
              key={`${res.id}-${res.latitude}`}
              type="button"
              onClick={() => handlePick(res)}
              className="w-full text-left px-3.5 py-2 rounded-xl hover:bg-white/10 text-xs text-white flex justify-between items-center"
            >
              <span className="font-normal">{res.name}</span>
              <span className="font-light text-zinc-400">
                {res.admin1 ? `${res.admin1}, ` : ''}
                {res.country}
              </span>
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
            onClick={() => handlePick(c)}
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
  );
}
