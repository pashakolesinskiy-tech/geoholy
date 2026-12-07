export type Locale = 'ru' | 'en';

export interface Church {
  id: string;
  name: string;
  nameEn?: string;
  nameBe?: string;
  lat: number;
  lon: number;
  address?: string;
  city?: string;
  phone?: string;
  website?: string;
  serviceTimes?: string;
  distanceKm: number;
  source: 'osm' | 'local';
}

export interface GeocodeResult {
  displayName: string;
  lat: number;
  lon: number;
}

export interface UserLocation {
  lat: number;
  lon: number;
  label?: string;
  source: 'gps' | 'manual' | 'preset';
}
