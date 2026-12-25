import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Category,
  FundingSummary,
  Initiative,
  Organization,
  Report,
} from "@/lib/types";

export type Supabase = SupabaseClient;

export async function listCategories(supabase: Supabase): Promise<Category[]> {
  const { data } = await supabase
    .from("categories")
    .select("id, slug, name_en, name_ta, description_en, description_ta, icon, sort_order")
    .order("sort_order", { ascending: true });
  return (data as Category[] | null) ?? [];
}

export async function fundingMap(
  supabase: Supabase,
  initiativeIds: string[],
): Promise<Record<string, FundingSummary>> {
  if (initiativeIds.length === 0) return {};
  const { data } = await supabase
    .from("initiative_funding")
    .select("initiative_id, verified_amount, verified_donations, open_pledges")
    .in("initiative_id", initiativeIds);
  const map: Record<string, FundingSummary> = {};
  for (const row of (data as FundingSummary[] | null) ?? []) {
    map[row.initiative_id] = row;
  }
  return map;
}

export type InitiativeWithRelations = Initiative & {
  categories?: Pick<Category, "name_en" | "name_ta" | "icon"> | null;
  organizations?: Pick<Organization, "name" | "status"> | null;
};

const PUBLIC_INITIATIVE_FIELDS =
  "id, slug, title_en, title_ta, summary_en, summary_ta, description_en, description_ta, category_id, organization_id, created_by, location_city, location_district, state, status, goal_amount, beneficiaries_target, donations_enabled, cover_image_url, is_demo, published_at, created_at, categories(name_en, name_ta, icon), organizations(name, status)";

export async function listPublishedInitiatives(
  supabase: Supabase,
  options: { limit?: number; categoryId?: string; district?: string; search?: string } = {},
): Promise<InitiativeWithRelations[]> {
  let query = supabase
    .from("initiatives")
    .select(PUBLIC_INITIATIVE_FIELDS)
    .in("status", ["published", "completed"])
    .order("published_at", { ascending: false, nullsFirst: false });

  if (options.categoryId) query = query.eq("category_id", options.categoryId);
  if (options.district) query = query.eq("location_district", options.district);
  if (options.search) {
    const term = options.search.replace(/[%,()]/g, " ").trim();
    if (term.length > 0) {
      query = query.or(`title_en.ilike.%${term}%,summary_en.ilike.%${term}%,title_ta.ilike.%${term}%,location_city.ilike.%${term}%`);
    }
  }
  if (options.limit) query = query.limit(options.limit);

  const { data } = await query;
  return (data as InitiativeWithRelations[] | null) ?? [];
}

export async function listDistricts(supabase: Supabase): Promise<string[]> {
  const { data } = await supabase
    .from("initiatives")
    .select("location_district")
    .in("status", ["published", "completed"]);
  const districts = new Set<string>();
  for (const row of (data as { location_district: string }[] | null) ?? []) {
    if (row.location_district) districts.add(row.location_district);
  }
  return [...districts].sort((a, b) => a.localeCompare(b));
}

export async function listPublishedReports(supabase: Supabase): Promise<Report[]> {
  const { data } = await supabase
    .from("reports")
    .select(
      "id, title_en, title_ta, summary_en, summary_ta, content_en, content_ta, report_type, initiative_id, period_start, period_end, total_received, total_utilized, status, is_demo, published_at, created_at",
    )
    .eq("status", "published")
    .order("published_at", { ascending: false, nullsFirst: false });
  return (data as Report[] | null) ?? [];
}

export async function getPlatformSettings(
  supabase: Supabase,
): Promise<Record<string, unknown>> {
  const { data } = await supabase.from("platform_settings").select("key, value");
  const settings: Record<string, unknown> = {};
  for (const row of (data as { key: string; value: unknown }[] | null) ?? []) {
    settings[row.key] = row.value;
  }
  return settings;
}


