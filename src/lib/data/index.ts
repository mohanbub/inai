import { LocalRepository } from "./local";
import { SupabaseRepository } from "./supabase";
import type { Repository } from "./types";

let cached: Repository | null = null;

/** Selects Supabase when configured; otherwise a file-backed local store for development. */
export function getRepository(): Repository {
  if (cached) return cached;
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
  cached = supabaseConfigured ? new SupabaseRepository() : new LocalRepository();
  return cached;
}

export type { Repository } from "./types";
