"use client";

import { createContext, useContext, useMemo } from "react";
import type { TranslationKey } from "@/lib/i18n/en";

type Locale = "en" | "ta";

type I18nValue = {
  locale: Locale;
  dict: Record<string, string>;
  t: (key: TranslationKey, vars?: Record<string, string | number | null | undefined>) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({
  locale,
  dict,
  children,
}: {
  locale: Locale;
  dict: Record<string, string>;
  children: React.ReactNode;
}) {
  const value = useMemo<I18nValue>(
    () => ({
      locale,
      dict,
      t: (key, vars) => {
        const template = dict[key] ?? key;
        if (!vars) return template;
        return template.replace(/\{(\w+)\}/g, (match, name: string) => {
          const v = vars[name];
          return v === undefined || v === null ? match : String(v);
        });
      },
    }),
    [locale, dict],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
