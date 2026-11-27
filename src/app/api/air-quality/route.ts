import { NextRequest, NextResponse } from 'next/server';
import { fetchAirQualityData } from '@/lib/open-meteo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const latStr = searchParams.get('lat');
    const lonStr = searchParams.get('lon');
    const city = searchParams.get('city') || 'Location';

    const lat = latStr ? parseFloat(latStr) : 28.6139;
    const lon = lonStr ? parseFloat(lonStr) : 77.209;

    if (isNaN(lat) || isNaN(lon)) {
      return NextResponse.json({ error: 'Invalid latitude or longitude' }, { status: 400 });
    }

    const data = await fetchAirQualityData(lat, lon, city);
    return NextResponse.json(data);
  } catch (err: any) {
    console.error('Error fetching air quality:', err);
    return NextResponse.json({ error: 'Failed to fetch air quality data' }, { status: 500 });
  }
}
