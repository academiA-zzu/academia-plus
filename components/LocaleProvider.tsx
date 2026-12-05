"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { LOCALE_COOKIE, localeMeta, translate, type Locale } from "@/lib/i18n";

type LocaleValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
};

const LocaleContext = createContext<LocaleValue | null>(null);

/**
 * The chosen language lives in a cookie so the server renders the first paint
 * in the right language.
 *
 * Switching reloads the document rather than only calling router.refresh():
 * half of every page (headings, subtitles, card titles) is rendered on the
 * server, and a refresh alone was seen to leave those in the previous language
 * while the client components had already moved on. One reload keeps the whole
 * page in a single language, with the correct lang and dir on <html>.
 */
export function LocaleProvider({
  initial,
  children,
}: {
  initial: Locale;
  children: React.ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initial);

  useEffect(() => {
    setLocaleState(initial);
  }, [initial]);

  function setLocale(next: Locale) {
    if (next === locale) return;
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
    document.documentElement.dir = localeMeta[next].dir;
    setLocaleState(next);
    window.location.reload();
  }

  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("useLocale must be used inside LocaleProvider");
  return value;
}

/** Translate one English sentence into the active language. */
export function useT() {
  const { locale } = useLocale();
  return (source: string, vars?: Record<string, string | number>) =>
    translate(locale, source, vars);
}
