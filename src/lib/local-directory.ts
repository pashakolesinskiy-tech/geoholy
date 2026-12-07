import rawDirectory from '@/data/belarus-churches.json';
import type { Church } from '@/types/church';
import { haversineDistanceKm } from './geo';

interface RawDirectoryChurch {
  id: string;
  name: string;
  nameEn?: string;
  city?: string;
  address?: string;
  website?: string;
  phone?: string;
  serviceTimes?: string;
  lat: number;
  lon: number;
}

const directory = rawDirectory as RawDirectoryChurch[];

/**
 * Finds churches from the curated Belarus JSON directory within radiusKm.
 */
export function findNearbyLocalChurches(
  lat: number,
  lon: number,
  radiusKm: number
): Church[] {
  const results: Church[] = [];

  for (const item of directory) {
    const distanceKm = haversineDistanceKm(lat, lon, item.lat, item.lon);
    if (distanceKm <= radiusKm) {
      results.push({
        id: item.id,
        name: item.name,
        nameEn: item.nameEn,
        lat: item.lat,
        lon: item.lon,
        address: item.address,
        city: item.city,
        phone: item.phone,
        website: item.website,
        serviceTimes: item.serviceTimes,
        distanceKm,
        source: 'local',
      });
    }
  }

  results.sort((a, b) => a.distanceKm - b.distanceKm);
  return results;
}

/**
 * Merges local directory churches with remote OSM results, deduplicating nearby pins (~150m).
 */
export function mergeChurches(
  localChurches: Church[],
  remoteChurches: Church[]
): Church[] {
  const merged = localChurches.map((c) => ({ ...c }));

  for (const remote of remoteChurches) {
    const match = merged.find(
      (local) => haversineDistanceKm(local.lat, local.lon, remote.lat, remote.lon) < 0.15
    );

    if (match) {
      if (!match.phone && remote.phone) match.phone = remote.phone;
      if (!match.website && remote.website) match.website = remote.website;
      if (!match.serviceTimes && remote.serviceTimes) match.serviceTimes = remote.serviceTimes;
    } else {
      merged.push(remote);
    }
  }

  merged.sort((a, b) => a.distanceKm - b.distanceKm);
  return merged;
}
