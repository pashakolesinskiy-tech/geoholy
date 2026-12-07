import { describe, expect, it } from 'vitest';
import {
  buildOverpassQuery,
  parseOverpassElements,
  parsePhotonFeatures,
  type OverpassElement,
  type PhotonFeature,
} from '../overpass';

describe('overpass utilities', () => {
  it('builds Overpass query targeting Baptist churches', () => {
    const query = buildOverpassQuery(53.9006, 27.559, 50000);
    expect(query).toContain('"denomination"~"baptist",i');
    expect(query).toContain('around:50000,53.900600,27.559000');
  });

  it('parses, deduplicates, and sorts elements by distance', () => {
    const elements: OverpassElement[] = [
      {
        type: 'node',
        id: 1,
        lat: 53.95,
        lon: 27.6,
        tags: {
          name: 'Церковь Свет Истины',
          denomination: 'baptist',
          'addr:city': 'Минск',
        },
      },
      {
        type: 'way',
        id: 2,
        center: { lat: 53.905, lon: 27.56 },
        tags: {
          name: 'Церковь ЕХБ Вифлеем',
          'name:en': 'Bethlehem Baptist Church',
          'addr:city': 'Минск',
          'addr:street': 'ул. Горецкого',
          'addr:housenumber': '93',
          phone: '+375 17 000-00-00',
          website: 'bethlehem.by',
          service_times: 'Su 10:00',
        },
      },
      {
        // Duplicate node within 40m of way/2 with fewer tags
        type: 'node',
        id: 3,
        lat: 53.90505,
        lon: 27.56005,
        tags: {
          name: 'Церковь ЕХБ Вифлеем',
        },
      },
    ];

    const churches = parseOverpassElements(elements, 53.9006, 27.559);
    expect(churches).toHaveLength(2);
    expect(churches[0].id).toBe('way/2');
    expect(churches[0].nameEn).toBe('Bethlehem Baptist Church');
    expect(churches[0].address).toBe('Минск, ул. Горецкого, 93');
    expect(churches[0].website).toBe('https://bethlehem.by');
    expect(churches[0].serviceTimes).toBe('Su 10:00');
    expect(churches[0].distanceKm).toBeLessThan(churches[1].distanceKm);
  });

  it('parses Photon features filtered by country BY and radius', () => {
    const features: PhotonFeature[] = [
      {
        geometry: { coordinates: [28.1413, 53.5254] },
        properties: {
          osm_type: 'W',
          osm_id: 380720106,
          name: 'Баптысцкая царква',
          countrycode: 'BY',
          city: 'Марьина Горка',
        },
      },
      {
        geometry: { coordinates: [21.0122, 52.2297] },
        properties: {
          osm_type: 'N',
          osm_id: 999,
          name: 'Baptist Church Warsaw',
          countrycode: 'PL',
        },
      },
    ];

    const churches = parsePhotonFeatures(features, 53.9006, 27.559, 150);
    expect(churches).toHaveLength(1);
    expect(churches[0].id).toBe('W/380720106');
    expect(churches[0].city).toBe('Марьина Горка');
  });
});
