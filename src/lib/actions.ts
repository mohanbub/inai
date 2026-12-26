import type { z } from "zod";
import { firstError } from "./validation";

export type ActionResult = { error?: string; success?: string };

export function parseForm<T extends z.ZodTypeAny>(
  formData: FormData,
  schema: T,
  listKeys: string[] = [],
  boolKeys: string[] = [],
): { ok: true; data: z.output<T> } | { ok: false; error: string } {
  const raw: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value !== "string") continue;
    raw[key] = listKeys.includes(key)
      ? value.split(",").map((s) => s.trim()).filter(Boolean)
      : value;
  }
  for (const key of boolKeys) {
    raw[key] = formData.get(key) === "true" || formData.get(key) === "on";
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  return { ok: true, data: parsed.data };
}

export function safeActionError(error: unknown): ActionResult {
  if (error instanceof Error) return { error: error.message };
  return { error: "Unexpected error. Please try again." };
}
