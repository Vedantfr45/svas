import { NextRequest, NextResponse } from 'next/server';
import { fetchAirQualityData } from '@/lib/open-meteo';
import { DEFAULT_COORDINATES } from '@/lib/constants';
import { apiErrorResponse, ApiErrorResponseBody } from '@/lib/api-result';
import { logger } from '@/lib/logger';
import { AirForecastData } from '@/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Fetch 48-hour local-timezone air quality telemetry for a coordinate pair.
 */
export async function GET(
  req: NextRequest
): Promise<NextResponse<AirForecastData | ApiErrorResponseBody>> {
  try {
    const { searchParams } = new URL(req.url);
    const latStr = searchParams.get('lat');
    const lonStr = searchParams.get('lon');
    const city = searchParams.get('city') || 'Location';

    const lat = latStr ? parseFloat(latStr) : DEFAULT_COORDINATES.lat;
    const lon = lonStr ? parseFloat(lonStr) : DEFAULT_COORDINATES.lon;

    if (Number.isNaN(lat) || Number.isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return apiErrorResponse('INVALID_COORDINATES', 'Invalid latitude or longitude', 400);
    }

    const data = await fetchAirQualityData(lat, lon, city);
    return NextResponse.json(data);
  } catch (err: unknown) {
    logger.error('AirQualityAPI', 'Error fetching air quality', err);
    return apiErrorResponse('UPSTREAM_ERROR', 'Failed to fetch air quality data', 500);
  }
}
