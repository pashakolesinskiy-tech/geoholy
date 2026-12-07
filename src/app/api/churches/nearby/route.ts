import { NextRequest, NextResponse } from 'next/server';
import { fetchNearbyBaptistChurches } from '@/lib/overpass';
import { findNearbyLocalChurches, mergeChurches } from '@/lib/local-directory';
import type { Church } from '@/types/church';

interface CacheEntry {
  churches: Church[];
  expiresAt: number;
}

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const nearbyCache = new Map<string, CacheEntry>();

function parseNumber(value: string | null): number | null {
  if (!value) return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const lat = parseNumber(searchParams.get('lat'));
  const lon = parseNumber(searchParams.get('lon'));
  const rawRadius = parseNumber(searchParams.get('radius')) ?? 50;

  if (lat === null || lon === null || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return NextResponse.json(
      { error: 'Invalid lat or lon query parameters' },
      { status: 400 }
    );
  }

  const radiusKm = Math.min(Math.max(rawRadius, 1), 200);
  const cacheKey = `${lat.toFixed(2)}:${lon.toFixed(2)}:${radiusKm}`;
  const now = Date.now();
  const cached = nearbyCache.get(cacheKey);

  if (cached && cached.expiresAt > now) {
    return NextResponse.json({
      churches: cached.churches,
      radiusKm,
      cached: true,
    });
  }

  const localChurches = findNearbyLocalChurches(lat, lon, radiusKm);

  let remoteChurches: Church[] = [];
  try {
    remoteChurches = await fetchNearbyBaptistChurches(lat, lon, radiusKm);
  } catch {
    if (localChurches.length === 0) {
      return NextResponse.json(
        { error: 'Failed to fetch nearby churches' },
        { status: 502 }
      );
    }
  }

  const churches = mergeChurches(localChurches, remoteChurches);

  nearbyCache.set(cacheKey, {
    churches,
    expiresAt: now + CACHE_TTL_MS,
  });

  return NextResponse.json({
    churches,
    radiusKm,
    cached: false,
  });
}
