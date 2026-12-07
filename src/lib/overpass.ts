import type { Church } from '@/types/church';
import { haversineDistanceKm } from './geo';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter',
  'https://z.overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

const PHOTON_ENDPOINT = 'https://photon.komoot.io/api/';
const PHOTON_SEARCH_TERMS = [
  'баптист',
  'баптысц',
  'церковь ехб',
  'дом молитвы ехб',
  'baptist',
];

export interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: {
    lat: number;
    lon: number;
  };
  tags?: Record<string, string>;
}

export interface OverpassResponse {
  elements?: OverpassElement[];
}

export function buildOverpassQuery(
  lat: number,
  lon: number,
  radiusMeters: number
): string {
  const r = Math.round(radiusMeters);
  const coord = `${r},${lat.toFixed(6)},${lon.toFixed(6)}`;
  return `
[out:json][timeout:15];
(
  nwr["amenity"="place_of_worship"]["denomination"~"baptist",i](around:${coord});
  nwr["amenity"="place_of_worship"]["name"~"баптист|баптысц|baptist|ехб",i](around:${coord});
);
out center tags;
`.trim();
}

function buildAddress(tags: Record<string, string>): string | undefined {
  if (tags['addr:full']) {
    return tags['addr:full'];
  }
  const parts: string[] = [];
  if (tags['addr:city']) parts.push(tags['addr:city']);
  if (tags['addr:street']) parts.push(tags['addr:street']);
  if (tags['addr:housenumber']) parts.push(tags['addr:housenumber']);
  return parts.length > 0 ? parts.join(', ') : undefined;
}

function normalizeWebsite(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function tagRichnessScore(church: Church): number {
  let score = 0;
  if (church.address) score += 2;
  if (church.phone) score += 1;
  if (church.website) score += 1;
  if (church.serviceTimes) score += 1;
  if (church.name !== 'Баптистская церковь') score += 1;
  return score;
}

/**
 * Parses raw Overpass API elements into deduplicated, distance-sorted Church objects.
 */
export function parseOverpassElements(
  elements: OverpassElement[],
  userLat: number,
  userLon: number
): Church[] {
  const seenIds = new Set<string>();
  const churches: Church[] = [];

  for (const el of elements) {
    const id = `${el.type}/${el.id}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (typeof lat !== 'number' || typeof lon !== 'number') continue;

    const tags = el.tags ?? {};
    const name =
      tags['name:ru'] ||
      tags['name'] ||
      tags['name:be'] ||
      tags['name:en'] ||
      'Баптистская церковь';

    const distanceKm = haversineDistanceKm(userLat, userLon, lat, lon);

    const candidate: Church = {
      id,
      name,
      nameEn: tags['name:en'] || undefined,
      nameBe: tags['name:be'] || undefined,
      lat,
      lon,
      address: buildAddress(tags),
      city: tags['addr:city'] || undefined,
      phone: tags['phone'] || tags['contact:phone'] || undefined,
      website: normalizeWebsite(tags['website'] || tags['contact:website'] || tags['url']),
      serviceTimes: tags['service_times'] || tags['opening_hours'] || undefined,
      distanceKm,
      source: 'osm',
    };

    // Deduplicate overlapping node/way representations within ~40 meters
    const duplicateIdx = churches.findIndex(
      (existing) => haversineDistanceKm(existing.lat, existing.lon, lat, lon) < 0.04
    );

    if (duplicateIdx >= 0) {
      if (tagRichnessScore(candidate) > tagRichnessScore(churches[duplicateIdx])) {
        churches[duplicateIdx] = candidate;
      }
    } else {
      churches.push(candidate);
    }
  }

  churches.sort((a, b) => a.distanceKm - b.distanceKm);
  return churches;
}

export interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: {
    osm_type?: string;
    osm_id?: number;
    name?: string;
    countrycode?: string;
    city?: string;
    street?: string;
    housenumber?: string;
  };
}

interface PhotonResponse {
  features?: PhotonFeature[];
}

export function parsePhotonFeatures(
  features: PhotonFeature[],
  userLat: number,
  userLon: number,
  radiusKm: number
): Church[] {
  const seenIds = new Set<string>();
  const churches: Church[] = [];

  for (const feature of features) {
    const props = feature.properties;
    const coords = feature.geometry?.coordinates;
    if (!props || !coords || coords.length < 2) continue;

    if (props.countrycode && props.countrycode.toUpperCase() !== 'BY') {
      continue;
    }

    const [lon, lat] = coords;
    if (typeof lat !== 'number' || typeof lon !== 'number') continue;

    const id = `${props.osm_type ?? 'osm'}/${props.osm_id ?? `${lat}:${lon}`}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const distanceKm = haversineDistanceKm(userLat, userLon, lat, lon);
    if (distanceKm > radiusKm) continue;

    const addressParts: string[] = [];
    if (props.city) addressParts.push(props.city);
    if (props.street) addressParts.push(props.street);
    if (props.housenumber) addressParts.push(props.housenumber);

    churches.push({
      id,
      name: props.name || 'Баптистская церковь',
      lat,
      lon,
      address: addressParts.length > 0 ? addressParts.join(', ') : undefined,
      city: props.city || undefined,
      distanceKm,
      source: 'osm',
    });
  }

  churches.sort((a, b) => a.distanceKm - b.distanceKm);
  return churches;
}

async function fetchNearbyChurchesFromPhoton(
  lat: number,
  lon: number,
  radiusKm: number
): Promise<Church[]> {
  const responses = await Promise.allSettled(
    PHOTON_SEARCH_TERMS.map(async (term) => {
      const url = new URL(PHOTON_ENDPOINT);
      url.searchParams.set('q', term);
      url.searchParams.set('lat', lat.toFixed(6));
      url.searchParams.set('lon', lon.toFixed(6));
      url.searchParams.set('limit', '30');
      url.searchParams.set('osm_tag', 'amenity:place_of_worship');

      const res = await fetch(url.toString(), {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'GeoHoly/1.0 (https://github.com/geoholy; baptist church locator)',
        },
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error(`Photon HTTP ${res.status}`);
      }
      const data = (await res.json()) as PhotonResponse;
      return data.features ?? [];
    })
  );

  const allFeatures: PhotonFeature[] = [];
  let anySucceeded = false;

  for (const result of responses) {
    if (result.status === 'fulfilled') {
      anySucceeded = true;
      allFeatures.push(...result.value);
    }
  }

  if (!anySucceeded) {
    throw new Error('All Overpass and Photon endpoints failed');
  }

  return parsePhotonFeatures(allFeatures, lat, lon, radiusKm);
}

/**
 * Fetches nearby Baptist churches from Overpass API with endpoint and Photon fallback.
 */
export async function fetchNearbyBaptistChurches(
  lat: number,
  lon: number,
  radiusKm: number
): Promise<Church[]> {
  const query = buildOverpassQuery(lat, lon, radiusKm * 1000);

  for (const endpoint of OVERPASS_ENDPOINTS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          Accept: 'application/json',
          'User-Agent': 'GeoHoly/1.0 (https://github.com/geoholy; baptist church locator)',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
        cache: 'no-store',
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        continue;
      }

      const rawText = await response.text();
      if (rawText.trim().startsWith('<')) {
        // Overpass returned an XML/HTML error page instead of JSON
        continue;
      }

      const data = JSON.parse(rawText) as OverpassResponse;
      return parseOverpassElements(data.elements ?? [], lat, lon);
    } catch {
      clearTimeout(timeoutId);
    }
  }

  return fetchNearbyChurchesFromPhoton(lat, lon, radiusKm);
}
