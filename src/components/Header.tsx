'use client';

import { MapPin } from 'lucide-react';
import type { Locale } from '@/types/church';
import { translations } from '@/lib/i18n';

interface HeaderProps {
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
}

export function Header({ locale, onLocaleChange }: HeaderProps) {
  const t = translations[locale];

  return (
    <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm">
          <MapPin className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold tracking-tight text-slate-900">
            {t.appName}
          </h1>
          <p className="truncate text-xs text-slate-500">{t.appSubtitle}</p>
        </div>
      </div>

      <div
        className="inline-flex shrink-0 rounded-lg border border-slate-200 bg-slate-100 p-0.5"
        role="group"
        aria-label="Language switcher"
      >
        {(['ru', 'en'] as const).map((lang) => {
          const active = locale === lang;
          return (
            <button
              key={lang}
              type="button"
              onClick={() => onLocaleChange(lang)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold uppercase transition-colors ${
                active
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang}
            </button>
          );
        })}
      </div>
    </header>
  );
}
