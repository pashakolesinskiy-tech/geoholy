import type { Locale } from '@/types/church';
import { translations } from './i18n';

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Calculates great-circle distance between two coordinates using the Haversine formula.
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * Formats a distance in kilometers into a localized human-readable string.
 */
export function formatDistance(distanceKm: number, locale: Locale): string {
  const t = translations[locale];
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    return `${meters} ${t.m}`;
  }
  if (distanceKm < 10) {
    return `${distanceKm.toFixed(1)} ${t.km}`;
  }
  return `${Math.round(distanceKm)} ${t.km}`;
}

export type RouteProvider = 'google' | 'yandex' | 'osm';

/**
 * Builds an external navigation URL to the church coordinates.
 */
export function buildExternalRouteUrl(
  lat: number,
  lon: number,
  provider: RouteProvider
): string {
  const coords = `${lat.toFixed(6)},${lon.toFixed(6)}`;
  switch (provider) {
    case 'google':
      return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(coords)}`;
    case 'yandex':
      return `https://yandex.by/maps/?rtext=~${encodeURIComponent(coords)}&rtt=auto`;
    case 'osm':
      return `https://www.openstreetmap.org/directions?to=${encodeURIComponent(coords)}`;
  }
}
