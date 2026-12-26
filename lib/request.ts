import { headers } from "next/headers";

/** Best-effort client fingerprint for rate limiting (never used for auth). */
export async function requestFingerprint(): Promise<{ ip: string; origin: string }> {
  const store = await headers();
  const forwarded = store.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || store.get("x-real-ip") || "unknown";
  const host = store.get("x-forwarded-host") ?? store.get("host") ?? "localhost:3000";
  const proto =
    store.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return { ip, origin: `${proto}://${host}` };
}
