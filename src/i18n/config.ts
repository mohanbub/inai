import type { Language } from "@/types/domain";

export const locales: Language[] = ["en", "ta"];
export const defaultLocale: Language = "en";
export const LOCALE_COOKIE = "inai_locale";

export function isLanguage(value: string | undefined | null): value is Language {
  return value === "en" || value === "ta";
}

export function languageLabel(lang: Language): string {
  return lang === "ta" ? "தமிழ்" : "English";
}
