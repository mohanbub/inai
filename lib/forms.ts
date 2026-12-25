import type { ZodError } from "zod";
import type { TranslationKey, Translator } from "@/lib/i18n";

export type ActionState = {
  ok: boolean;
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string>;
  data?: Record<string, string | number>;
} | null;

export function fieldErrorsFrom(error: ZodError, t: Translator): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) {
      errors[key] = t(issue.message as TranslationKey);
    }
  }
  return errors;
}

export function invalidState(error: ZodError, t: Translator): ActionState {
  return {
    ok: false,
    error: t("common.invalid"),
    fieldErrors: fieldErrorsFrom(error, t),
  };
}

export function errorState(message: string): ActionState {
  return { ok: false, error: message };
}

export function successState(
  success: string,
  data?: Record<string, string | number>,
): ActionState {
  return { ok: true, success, data };
}

export function formString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export function formFile(formData: FormData, key: string): File | null {
  const value = formData.get(key);
  if (!value || typeof value === "string") return null;
  if (value.size === 0) return null;
  return value;
}

export function formEntries(formData: FormData): Record<string, string> {
  const entries: Record<string, string> = {};
  formData.forEach((value, key) => {
    if (typeof value === "string") entries[key] = value;
  });
  return entries;
}
