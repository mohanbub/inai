/**
 * INAI public client configuration.
 * The Supabase anon key is public by design; all data protection is enforced by
 * Row Level Security in supabase/migrations/.
 * Leave blank to run in local demo mode (localStorage-backed, not for production).
 */
window.INAI_CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: "",
  appName: "INAI",
  pilotDistrict: "Tiruvannamalai",
  donationsEnabled: false,
  supportEmail: "contact@inai.org.in",
};
