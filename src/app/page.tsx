'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Compass, RefreshCw } from 'lucide-react';
import type { Church, Locale, UserLocation } from '@/types/church';
import { BELARUS_CITY_PRESETS, translations } from '@/lib/i18n';
import { Header } from '@/components/Header';
import { LocationControls } from '@/components/LocationControls';
import { NearestChurchCard } from '@/components/NearestChurchCard';
import { ChurchList } from '@/components/ChurchList';

const ChurchMap = dynamic(
  () => import('@/components/ChurchMap').then((mod) => mod.ChurchMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[320px] items-center justify-center bg-slate-100 text-sm text-slate-500">
        Loading map...
      </div>
    ),
  }
);

const MINSK_FALLBACK = BELARUS_CITY_PRESETS[0];

export default function HomePage() {
  const [locale, setLocale] = useState<Locale>('ru');
  const [radiusKm, setRadiusKm] = useState<number>(50);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [churches, setChurches] = useState<Church[]>([]);
  const [selectedChurchId, setSelectedChurchId] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(true);
  const [isLoadingChurches, setIsLoadingChurches] = useState<boolean>(false);
  const [geoNoticeKey, setGeoNoticeKey] = useState<
    'geoDenied' | 'geoInsecureContext' | 'geoUnavailable' | 'geoUnsupported' | null
  >(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const t = translations[locale];

  const loadChurches = useCallback(
    async (loc: UserLocation, radius: number) => {
      setIsLoadingChurches(true);
      setFetchError(null);
      try {
        const res = await fetch(
          `/api/churches/nearby?lat=${loc.lat}&lon=${loc.lon}&radius=${radius}`
        );
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as { churches?: Church[] };
        const list = data.churches ?? [];
        setChurches(list);
        setSelectedChurchId(list[0]?.id ?? null);
      } catch {
        setFetchError(translations[locale].fetchError);
        setChurches([]);
        setSelectedChurchId(null);
      } finally {
        setIsLoadingChurches(false);
      }
    },
    [locale]
  );

  const requestGps = useCallback(() => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      setIsLocating(false);
      setGeoNoticeKey('geoUnsupported');
      setUserLocation({
        lat: MINSK_FALLBACK.lat,
        lon: MINSK_FALLBACK.lon,
        label: MINSK_FALLBACK.label[locale],
        source: 'preset',
      });
      return;
    }

    if (!window.isSecureContext) {
      setIsLocating(false);
      setGeoNoticeKey('geoInsecureContext');
      setUserLocation((prev) =>
        prev ?? {
          lat: MINSK_FALLBACK.lat,
          lon: MINSK_FALLBACK.lon,
          label: MINSK_FALLBACK.label[locale],
          source: 'preset',
        }
      );
      return;
    }

    setIsLocating(true);
    setGeoNoticeKey(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        setUserLocation({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
          source: 'gps',
        });
      },
      (error) => {
        setIsLocating(false);
        setGeoNoticeKey(
          !window.isSecureContext
            ? 'geoInsecureContext'
            : error.code === error.PERMISSION_DENIED
              ? 'geoDenied'
              : 'geoUnavailable'
        );
        setUserLocation((prev) =>
          prev ?? {
            lat: MINSK_FALLBACK.lat,
            lon: MINSK_FALLBACK.lon,
            label: MINSK_FALLBACK.label[locale],
            source: 'preset',
          }
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [locale]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      queueMicrotask(() => {
        setIsLocating(false);
        setGeoNoticeKey('geoUnsupported');
        setUserLocation({
          lat: MINSK_FALLBACK.lat,
          lon: MINSK_FALLBACK.lon,
          label: MINSK_FALLBACK.label.ru,
          source: 'preset',
        });
      });
      return;
    }

    if (!window.isSecureContext) {
      queueMicrotask(() => {
        setIsLocating(false);
        setGeoNoticeKey('geoInsecureContext');
        setUserLocation({
          lat: MINSK_FALLBACK.lat,
          lon: MINSK_FALLBACK.lon,
          label: MINSK_FALLBACK.label.ru,
          source: 'preset',
        });
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        setUserLocation({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
          source: 'gps',
        });
      },
      (error) => {
        setIsLocating(false);
        setGeoNoticeKey(
          !window.isSecureContext
            ? 'geoInsecureContext'
            : error.code === error.PERMISSION_DENIED
              ? 'geoDenied'
              : 'geoUnavailable'
        );
        setUserLocation((prev) =>
          prev ?? {
            lat: MINSK_FALLBACK.lat,
            lon: MINSK_FALLBACK.lon,
            label: MINSK_FALLBACK.label.ru,
            source: 'preset',
          }
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  useEffect(() => {
    if (!userLocation) return;
    let cancelled = false;

    const run = async () => {
      await Promise.resolve();
      if (cancelled) return;
      await loadChurches(userLocation, radiusKm);
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [userLocation, radiusKm, loadChurches]);

  const nearestChurch = churches[0] ?? null;
  const remainingChurches = churches.slice(1);

  return (
    <div className="flex min-h-screen flex-col lg:h-screen lg:overflow-hidden">
      <Header locale={locale} onLocaleChange={setLocale} />

      <main className="flex flex-1 flex-col lg:flex-row lg:overflow-hidden">
        <aside className="order-2 flex w-full flex-col border-t border-slate-200 bg-slate-50 lg:order-1 lg:w-[430px] lg:shrink-0 lg:border-r lg:border-t-0 lg:overflow-hidden">
          <LocationControls
            locale={locale}
            radiusKm={radiusKm}
            isLocating={isLocating}
            userLocation={userLocation}
            onRequestGps={requestGps}
            onSelectLocation={(loc) => {
              setGeoNoticeKey(null);
              setUserLocation(loc);
            }}
            onRadiusChange={setRadiusKm}
          />

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {geoNoticeKey && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>{t[geoNoticeKey]}</span>
              </div>
            )}

            {fetchError && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <span>{fetchError}</span>
                {userLocation && (
                  <button
                    type="button"
                    onClick={() => loadChurches(userLocation, radiusKm)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700"
                  >
                    <RefreshCw className="h-3 w-3" />
                    {t.retry}
                  </button>
                )}
              </div>
            )}

            {isLoadingChurches ? (
              <div className="space-y-3">
                <p className="text-xs font-medium text-slate-500">
                  {t.loadingChurches}
                </p>
                <div className="h-36 animate-pulse rounded-2xl bg-slate-200" />
                <div className="h-20 animate-pulse rounded-xl bg-slate-200" />
                <div className="h-20 animate-pulse rounded-xl bg-slate-200" />
              </div>
            ) : nearestChurch ? (
              <>
                <NearestChurchCard
                  church={nearestChurch}
                  locale={locale}
                  isSelected={selectedChurchId === nearestChurch.id}
                  onSelect={() => setSelectedChurchId(nearestChurch.id)}
                />
                <ChurchList
                  churches={remainingChurches}
                  locale={locale}
                  selectedChurchId={selectedChurchId}
                  onSelectChurch={(church) => setSelectedChurchId(church.id)}
                />
              </>
            ) : !fetchError && userLocation ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center">
                <Compass className="mx-auto h-8 w-8 text-slate-400" />
                <h2 className="mt-2 text-sm font-bold text-slate-900">
                  {t.noChurchesTitle}
                </h2>
                <p className="mt-1 text-xs text-slate-500">{t.noChurchesHint}</p>
                {radiusKm < 150 && (
                  <button
                    type="button"
                    onClick={() => setRadiusKm(150)}
                    className="mt-3 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    {t.expandRadius}
                  </button>
                )}
              </div>
            ) : null}
          </div>

          <footer className="border-t border-slate-200 bg-white px-4 py-2 text-[11px] text-slate-400">
            {t.osmAttribution}
          </footer>
        </aside>

        <section className="order-1 h-[320px] w-full shrink-0 sm:h-[380px] lg:order-2 lg:h-full lg:flex-1">
          <ChurchMap
            locale={locale}
            userLocation={userLocation}
            churches={churches}
            selectedChurchId={selectedChurchId}
            onSelectChurch={(church) => setSelectedChurchId(church.id)}
          />
        </section>
      </main>
    </div>
  );
}
