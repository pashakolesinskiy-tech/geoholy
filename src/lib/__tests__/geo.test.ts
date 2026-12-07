import { describe, expect, it } from 'vitest';
import {
  buildExternalRouteUrl,
  formatDistance,
  haversineDistanceKm,
} from '../geo';

describe('geo utilities', () => {
  it('computes approximate distance between Minsk and Brest', () => {
    const distance = haversineDistanceKm(53.9006, 27.559, 52.0976, 23.7341);
    expect(distance).toBeGreaterThan(315);
    expect(distance).toBeLessThan(340);
  });

  it('returns 0 for identical coordinates', () => {
    expect(haversineDistanceKm(53.9, 27.55, 53.9, 27.55)).toBe(0);
  });

  it('formats distances in Russian and English', () => {
    expect(formatDistance(0.45, 'ru')).toBe('450 м');
    expect(formatDistance(0.45, 'en')).toBe('450 m');
    expect(formatDistance(2.34, 'ru')).toBe('2.3 км');
    expect(formatDistance(2.34, 'en')).toBe('2.3 km');
    expect(formatDistance(18.7, 'ru')).toBe('19 км');
  });

  it('builds valid external navigation URLs', () => {
    expect(buildExternalRouteUrl(53.9, 27.55, 'google')).toContain(
      'google.com/maps/dir'
    );
    expect(buildExternalRouteUrl(53.9, 27.55, 'yandex')).toContain(
      'yandex.by/maps'
    );
    expect(buildExternalRouteUrl(53.9, 27.55, 'osm')).toContain(
      'openstreetmap.org/directions'
    );
  });
});
