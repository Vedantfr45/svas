import { NextRequest, NextResponse } from 'next/server';
import { searchCities, POPULAR_INDIAN_CITIES, CityGeocodeResult } from '@/lib/open-meteo';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Search Indian/global cities for profile location selection.
 */
export async function GET(
  req: NextRequest
): Promise<NextResponse<{ results: CityGeocodeResult[] }>> {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get('q');

    if (!q || q.trim().length < 2) {
      return NextResponse.json({ results: POPULAR_INDIAN_CITIES });
    }

    const results = await searchCities(q);
    return NextResponse.json({ results });
  } catch (err: unknown) {
    logger.error('GeocodeAPI', 'Error in geocoding', err);
    return NextResponse.json({ results: POPULAR_INDIAN_CITIES });
  }
}
