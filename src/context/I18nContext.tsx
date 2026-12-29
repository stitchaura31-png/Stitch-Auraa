import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  detectBrowserLocale,
  getTranslation,
  SUPPORTED_LOCALES,
  type LocaleCode,
  type LocaleDefinition,
  type TranslationStrings,
} from '../i18n/translations';

const LOCALE_STORAGE_KEY = 'stitch_auraa_locale_v1';

interface I18nContextValue {
  locale: LocaleCode;
  localeInfo: LocaleDefinition;
  locales: LocaleDefinition[];
  dir: 'ltr' | 'rtl';
  isRtl: boolean;
  setLocale: (next: LocaleCode) => void;
  t: (key: keyof TranslationStrings) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function loadInitialLocale(): LocaleCode {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved && SUPPORTED_LOCALES.some((l) => l.code === saved)) {
      return saved as LocaleCode;
    }
  } catch {
    // ignore storage errors
  }
  return detectBrowserLocale();
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>(loadInitialLocale);

  const localeInfo = useMemo(
    () => SUPPORTED_LOCALES.find((l) => l.code === locale) ?? SUPPORTED_LOCALES[0],
    [locale]
  );

  useEffect(() => {
    document.documentElement.lang = localeInfo.code;
    document.documentElement.dir = localeInfo.dir;
  }, [localeInfo]);

  const setLocale = useCallback((next: LocaleCode) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const t = useCallback(
    (key: keyof TranslationStrings) => getTranslation(locale, key),
    [locale]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      localeInfo,
      locales: SUPPORTED_LOCALES,
      dir: localeInfo.dir,
      isRtl: localeInfo.dir === 'rtl',
      setLocale,
      t,
    }),
    [locale, localeInfo, setLocale, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
