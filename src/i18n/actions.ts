"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isLanguage, LOCALE_COOKIE } from "./config";
import type { Language } from "@/types/domain";

export async function setLocale(locale: Language) {
  if (!isLanguage(locale)) return;
  const store = await cookies();
  store.set(LOCALE_COOKIE, locale, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath("/", "layout");
}
