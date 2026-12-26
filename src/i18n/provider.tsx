"use client";

import { createContext, useContext, useOptimistic, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { dictionaries, type Dictionary } from "./dictionaries";
import { setLocale as setLocaleAction } from "./actions";
import type { Language } from "@/types/domain";

interface I18nContextValue {
  locale: Language;
  t: Dictionary;
  setLocale: (locale: Language) => void;
  pending: boolean;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  initialLocale,
  children,
}: {
  initialLocale: Language;
  children: ReactNode;
}) {
  const router = useRouter();
  const [locale, setOptimisticLocale] = useOptimistic(initialLocale);
  const [pending, startTransition] = useTransition();

  const changeLocale = (next: Language) => {
    startTransition(async () => {
      setOptimisticLocale(next);
      await setLocaleAction(next);
      router.refresh();
    });
  };

  return (
    <I18nContext.Provider
      value={{ locale, t: dictionaries[locale], setLocale: changeLocale, pending }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
