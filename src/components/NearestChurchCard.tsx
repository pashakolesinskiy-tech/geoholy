'use client';

import { Clock, Globe, MapPin, Navigation, Phone } from 'lucide-react';
import type { Church, Locale } from '@/types/church';
import { buildExternalRouteUrl, formatDistance } from '@/lib/geo';
import { getLocalizedChurchName, translations } from '@/lib/i18n';

interface NearestChurchCardProps {
  church: Church;
  locale: Locale;
  isSelected: boolean;
  onSelect: () => void;
}

export function NearestChurchCard({
  church,
  locale,
  isSelected,
  onSelect,
}: NearestChurchCardProps) {
  const t = translations[locale];
  const name = getLocalizedChurchName(church, locale);

  return (
    <div
      onClick={onSelect}
      className={`cursor-pointer rounded-2xl border bg-gradient-to-br from-amber-50 via-white to-white p-4 shadow-sm transition ${
        isSelected
          ? 'border-amber-500 ring-2 ring-amber-500/20'
          : 'border-amber-200 hover:border-amber-400'
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-semibold text-white">
          {t.nearestBadge}
        </span>
        <span className="rounded-lg bg-slate-900 px-2.5 py-0.5 text-xs font-bold text-white">
          {formatDistance(church.distanceKm, locale)}
        </span>
      </div>

      <h2 className="text-base font-bold leading-snug text-slate-900">{name}</h2>

      <p className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-600">
        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span>{church.address ?? t.addressFallback}</span>
      </p>

      {church.serviceTimes && (
        <p className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-600">
          <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            <strong className="font-medium text-slate-700">{t.serviceTimes}:</strong>{' '}
            {church.serviceTimes}
          </span>
        </p>
      )}

      {(church.phone || church.website) && (
        <div className="mt-2 flex flex-wrap gap-3 text-xs">
          {church.phone && (
            <a
              href={`tel:${church.phone}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
            >
              <Phone className="h-3.5 w-3.5" />
              {church.phone}
            </a>
          )}
          {church.website && (
            <a
              href={church.website}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
            >
              <Globe className="h-3.5 w-3.5" />
              {t.website}
            </a>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-amber-100 pt-3">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
          <Navigation className="h-3.5 w-3.5" />
          {t.routeLabel}:
        </span>
        <a
          href={buildExternalRouteUrl(church.lat, church.lon, 'google')}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
        >
          {t.routeGoogle}
        </a>
        <a
          href={buildExternalRouteUrl(church.lat, church.lon, 'yandex')}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          {t.routeYandex}
        </a>
      </div>
    </div>
  );
}
