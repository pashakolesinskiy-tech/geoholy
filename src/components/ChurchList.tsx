'use client';

import { MapPin, Navigation } from 'lucide-react';
import type { Church, Locale } from '@/types/church';
import { buildExternalRouteUrl, formatDistance } from '@/lib/geo';
import { getLocalizedChurchName, translations } from '@/lib/i18n';

interface ChurchListProps {
  churches: Church[];
  locale: Locale;
  selectedChurchId: string | null;
  onSelectChurch: (church: Church) => void;
}

export function ChurchList({
  churches,
  locale,
  selectedChurchId,
  onSelectChurch,
}: ChurchListProps) {
  const t = translations[locale];

  if (churches.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
        {t.otherChurches} ({churches.length})
      </h3>
      <ul className="space-y-2">
        {churches.map((church) => {
          const isSelected = church.id === selectedChurchId;
          const name = getLocalizedChurchName(church, locale);

          return (
            <li key={church.id}>
              <div
                onClick={() => onSelectChurch(church)}
                className={`cursor-pointer rounded-xl border bg-white p-3 transition ${
                  isSelected
                    ? 'border-blue-500 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900">{name}</h4>
                  <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                    {formatDistance(church.distanceKm, locale)}
                  </span>
                </div>

                <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-500">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>{church.address ?? t.addressFallback}</span>
                </p>

                <div className="mt-2 flex items-center gap-2">
                  <a
                    href={buildExternalRouteUrl(church.lat, church.lon, 'google')}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
                  >
                    <Navigation className="h-3 w-3" />
                    {t.routeGoogle}
                  </a>
                  <a
                    href={buildExternalRouteUrl(church.lat, church.lon, 'yandex')}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
                  >
                    {t.routeYandex}
                  </a>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
