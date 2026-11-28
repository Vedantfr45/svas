import { useState, useCallback, useRef } from 'react';
import { AirForecastData, UserProfile } from '@/types';
import { DEFAULT_CITY, DEFAULT_COORDINATES } from '@/lib/constants';
import { getLocationCacheKey } from '@/hooks/usePlanCache';
import { logger } from '@/lib/logger';

/** Return value of the `useAirQuality` hook. */
export interface UseAirQualityResult {
  airData: AirForecastData | null;
  isRefreshingAir: boolean;
  loadAirData: (profile: UserProfile | null, force?: boolean) => Promise<AirForecastData | null>;
}

/**
 * Fetch and cache live 48-hour air quality telemetry with in-flight deduplication
 * and stale-response cancellation when the user switches cities.
 */
export function useAirQuality(): UseAirQualityResult {
  const [airData, setAirData] = useState<AirForecastData | null>(null);
  const [isRefreshingAir, setIsRefreshingAir] = useState(false);

  const requestIdRef = useRef(0);
  const inFlightKeyRef = useRef('');
  const inFlightPromiseRef = useRef<Promise<AirForecastData | null> | null>(null);

  const loadAirData = useCallback(
    async (prof: UserProfile | null, force: boolean = false): Promise<AirForecastData | null> => {
      const locKey = getLocationCacheKey(prof);
      if (!force && inFlightKeyRef.current === locKey && inFlightPromiseRef.current) {
        return inFlightPromiseRef.current;
      }

      const requestId = ++requestIdRef.current;
      inFlightKeyRef.current = locKey;
      setIsRefreshingAir(true);

      const lat = prof?.coordinates.lat ?? DEFAULT_COORDINATES.lat;
      const lon = prof?.coordinates.lon ?? DEFAULT_COORDINATES.lon;
      const city = prof?.city ?? DEFAULT_CITY;

      const fetchPromise = (async (): Promise<AirForecastData | null> => {
        try {
          const res = await fetch(
            `/api/air-quality?lat=${lat}&lon=${lon}&city=${encodeURIComponent(city)}`
          );
          if (!res.ok) throw new Error(`Air quality fetch failed (${res.status})`);
          const data = (await res.json()) as AirForecastData;

          if (requestId !== requestIdRef.current) {
            return null;
          }
          setAirData(data);
          return data;
        } catch (err: unknown) {
          logger.error('AirQualityHook', 'Failed fetching air quality data', err);
          return null;
        } finally {
          if (requestId === requestIdRef.current) {
            inFlightKeyRef.current = '';
            inFlightPromiseRef.current = null;
            setIsRefreshingAir(false);
          }
        }
      })();

      inFlightPromiseRef.current = fetchPromise;
      return fetchPromise;
    },
    []
  );

  return { airData, isRefreshingAir, loadAirData };
}
