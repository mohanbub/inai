/**
 * INAI static frontend configuration (public values only).
 * The Supabase anon key is public; all protection is enforced by PostgreSQL RLS
 * in supabase/migrations/. Leave blank to use the localStorage demo dataset
 * generated from scripts/seed.mjs.
 */
window.INAI_CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: "",
  contactEmail: "hello@inai.org",
  contactPhone: "",
  contactAddress: "INAI Pilot Office, Tiruvannamalai, Tamil Nadu 606601",
  donationsEnabled: false,
  demoPassword: "INAI-Demo-2026",
};
