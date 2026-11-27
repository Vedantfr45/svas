import { NextRequest, NextResponse } from 'next/server';
import { searchCities, POPULAR_INDIAN_CITIES } from '@/lib/open-meteo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get('q');

    if (!q || q.trim().length < 2) {
      return NextResponse.json({ results: POPULAR_INDIAN_CITIES });
    }

    const results = await searchCities(q);
    return NextResponse.json({ results });
  } catch (err: any) {
    console.error('Error in geocoding:', err);
    return NextResponse.json({ results: POPULAR_INDIAN_CITIES });
  }
}
