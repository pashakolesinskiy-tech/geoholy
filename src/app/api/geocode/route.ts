import { NextRequest, NextResponse } from 'next/server';
import type { GeocodeResult } from '@/types/church';

interface NominatimItem {
  display_name: string;
  lat: string;
  lon: string;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const query = searchParams.get('q')?.trim();
  const lang = searchParams.get('lang') === 'en' ? 'en' : 'ru';

  if (!query || query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('q', query);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('countrycodes', 'by');
  url.searchParams.set('limit', '5');
  url.searchParams.set('accept-language', lang);

  try {
    const response = await fetch(url.toString(), {
      headers: {
        'User-Agent': 'GeoHoly/1.0 (https://github.com/geoholy; baptist church locator)',
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Geocoding error: ${response.status}` },
        { status: 502 }
      );
    }

    const raw = (await response.json()) as NominatimItem[];
    const results: GeocodeResult[] = raw
      .map((item) => ({
        displayName: item.display_name,
        lat: Number(item.lat),
        lon: Number(item.lon),
      }))
      .filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lon));

    return NextResponse.json({ results });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Geocoding failed';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
