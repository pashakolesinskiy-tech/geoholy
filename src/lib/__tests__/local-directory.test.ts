import { describe, expect, it } from 'vitest';
import { findNearbyLocalChurches, mergeChurches } from '../local-directory';

describe('local directory', () => {
  it('finds Salvation Baptist Church in Ushachi', () => {
    const results = findNearbyLocalChurches(55.176, 28.616, 15);
    expect(results.length).toBeGreaterThanOrEqual(1);
    expect(results[0].id).toBe('by-ushachi-salvation');
    expect(results[0].name).toContain('Спасение');
  });

  it('finds Minsk churches within 15 km', () => {
    const results = findNearbyLocalChurches(53.9006, 27.559, 15);
    expect(results.length).toBeGreaterThanOrEqual(6);
    for (let i = 1; i < results.length; i++) {
      expect(results[i].distanceKm).toBeGreaterThanOrEqual(results[i - 1].distanceKm);
    }
  });

  it('merges and enriches local churches with remote tags without duplicating', () => {
    const local = findNearbyLocalChurches(53.9006, 27.559, 15).slice(0, 1);
    const merged = mergeChurches(local, [
      {
        id: 'osm/1',
        name: 'Duplicate OSM',
        lat: local[0].lat + 0.0001,
        lon: local[0].lon + 0.0001,
        phone: '+375 17 123-45-67',
        distanceKm: local[0].distanceKm,
        source: 'osm',
      },
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0].phone).toBe('+375 17 123-45-67');
  });
});
