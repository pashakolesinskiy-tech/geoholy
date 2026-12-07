'use client';

import { useState } from 'react';
import { LocateFixed, Search, Loader2 } from 'lucide-react';
import type { GeocodeResult, Locale, UserLocation } from '@/types/church';
import {
  BELARUS_CITY_PRESETS,
  SEARCH_RADII_KM,
  translations,
} from '@/lib/i18n';

interface LocationControlsProps {
  locale: Locale;
  radiusKm: number;
  isLocating: boolean;
  userLocation: UserLocation | null;
  onRequestGps: () => void;
  onSelectLocation: (loc: UserLocation) => void;
  onRadiusChange: (radiusKm: number) => void;
}

export function LocationControls({
  locale,
  radiusKm,
  isLocating,
  userLocation,
  onRequestGps,
  onSelectLocation,
  onRadiusChange,
}: LocationControlsProps) {
  const t = translations[locale];
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<GeocodeResult[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    setIsSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(
        `/api/geocode?q=${encodeURIComponent(trimmed)}&lang=${locale}`
      );
      const data = (await res.json()) as { results?: GeocodeResult[]; error?: string };
      const results = data.results ?? [];
      if (results.length === 0) {
        setSuggestions([]);
        setSearchError(t.geocodeEmpty);
      } else if (results.length === 1) {
        setSuggestions([]);
        onSelectLocation({
          lat: results[0].lat,
          lon: results[0].lon,
          label: results[0].displayName,
          source: 'manual',
        });
      } else {
        setSuggestions(results);
      }
    } catch {
      setSearchError(t.fetchError);
    } finally {
      setIsSearching(false);
    }
  }

  return (
    <div className="space-y-3 border-b border-slate-200 bg-white p-4">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onRequestGps}
          disabled={isLocating}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLocating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LocateFixed className="h-4 w-4" />
          )}
          <span>{isLocating ? t.locating : t.useMyLocation}</span>
        </button>

        <select
          aria-label={t.radiusLabel}
          value={radiusKm}
          onChange={(e) => onRadiusChange(Number(e.target.value))}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-blue-500"
        >
          {SEARCH_RADII_KM.map((r) => (
            <option key={r} value={r}>
              {r} {t.km}
            </option>
          ))}
        </select>
      </div>

      <form onSubmit={handleSearch} className="relative flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchError(null);
            }}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:bg-white"
          />
        </div>
        <button
          type="submit"
          disabled={isSearching || query.trim().length < 2}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          {isSearching ? t.searchingAddress : t.searchButton}
        </button>
      </form>

      {searchError && (
        <p className="text-xs text-rose-600">{searchError}</p>
      )}

      {suggestions.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-sm">
          {suggestions.map((item, idx) => (
            <li key={`${item.lat}-${item.lon}-${idx}`}>
              <button
                type="button"
                onClick={() => {
                  setSuggestions([]);
                  onSelectLocation({
                    lat: item.lat,
                    lon: item.lon,
                    label: item.displayName,
                    source: 'manual',
                  });
                }}
                className="w-full px-3 py-2 text-left text-xs text-slate-700 transition hover:bg-slate-50"
              >
                {item.displayName}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-slate-500">
          {t.quickCities}
        </span>
        {BELARUS_CITY_PRESETS.map((city) => {
          const isCurrent =
            userLocation?.source === 'preset' &&
            Math.abs(userLocation.lat - city.lat) < 0.001 &&
            Math.abs(userLocation.lon - city.lon) < 0.001;
          return (
            <button
              key={city.id}
              type="button"
              onClick={() => {
                setSuggestions([]);
                setSearchError(null);
                onSelectLocation({
                  lat: city.lat,
                  lon: city.lon,
                  label: city.label[locale],
                  source: 'preset',
                });
              }}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                isCurrent
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {city.label[locale]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
