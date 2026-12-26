import { cookies } from "next/headers";
import { defaultLocale, isLanguage, LOCALE_COOKIE } from "./config";
import { dictionaries } from "./dictionaries";
export { dictionaries } from "./dictionaries";
import type { Dictionary } from "./types";
import type { Language } from "@/types/domain";

export async function getLocale(): Promise<Language> {
  const store = await cookies();
  return isLanguage(store.get(LOCALE_COOKIE)?.value) ? (store.get(LOCALE_COOKIE)!.value as Language) : defaultLocale;
}

export async function getDictionary(): Promise<{ locale: Language; t: Dictionary }> {
  const locale = await getLocale();
  return { locale, t: dictionaries[locale] };
}

export type { Dictionary };
