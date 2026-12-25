import { en, type TranslationKey } from "./en";
import { ta } from "./ta";

export const LOCALES = ["en", "ta"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_COOKIE = "annai_locale";
export const DEFAULT_LOCALE: Locale = "en";

export type { TranslationKey };

export const dictionaries: Record<Locale, Record<TranslationKey, string>> = {
  en,
  ta,
};

export type Translator = (
  key: TranslationKey,
  vars?: Record<string, string | number | null | undefined>,
) => string;

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "ta";
}

export function translate(
  locale: Locale,
  key: TranslationKey,
  vars?: Record<string, string | number | null | undefined>,
): string {
  const dict = dictionaries[locale] ?? en;
  const template = dict[key] ?? en[key] ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined || value === null ? match : String(value);
  });
}

export function getTranslator(locale: Locale): Translator {
  return (key, vars) => translate(locale, key, vars);
}

/** Picks the Tamil column when the reader prefers Tamil and a translation exists. */
export function pick(
  locale: Locale,
  english: string | null | undefined,
  tamil: string | null | undefined,
): string {
  if (locale === "ta" && tamil && tamil.trim().length > 0) return tamil;
  return english ?? tamil ?? "";
}

export function formatDate(
  value: string | Date | null | undefined,
  locale: Locale,
): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale === "ta" ? "ta-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatINR(amount: number | string | null | undefined): string {
  const value = typeof amount === "string" ? Number(amount) : amount;
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}
