import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { slugify, toPublicRequest } from "@/lib/utils";
import type {
  AuditLog,
  ContactMessage,
  ImpactReport,
  Initiative,
  InitiativeUpdate,
  InitiativeWithOrganization,
  Organization,
  PlatformStats,
  Profile,
  PublicSupportRequest,
  SupportRequest,
  UserRole,
  VerificationStatus,
  VolunteerApplication,
  VolunteerStatus,
  InitiativeStatus,
} from "@/types/domain";
import type {
  InitiativeFilters,
  RegisterInput,
  Repository,
  RequestAdminInput,
} from "./types";

function assert(condition: unknown, message = "Permission denied"): asserts condition {
  if (!condition) throw new Error(message);
}

export class SupabaseRepository implements Repository {
  readonly mode = "supabase" as const;

  private client() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    assert(url && key, "Supabase URL and anon key are required");
    return createServerClient(url, key, {
      cookies: {
        getAll: async () => (await cookies()).getAll(),
        setAll: async (
          cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>,
        ) => {
          try {
            const store = await cookies();
            cookiesToSet.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // Server Components cannot set cookies; actions and route handlers do.
          }
        },
      },
    });
  }

  private async actor(): Promise<Profile | null> {
    const supabase = this.client();
    const { data: userData, error } = await supabase.auth.getUser();
    if (error || !userData.user) return null;
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userData.user.id)
      .single();
    return (data as Profile | null) ?? null;
  }

  private async requireActor(): Promise<Profile> {
    const actor = await this.actor();
    assert(actor, "Authentication required");
    return actor;
  }

  private async requireAdmin(): Promise<Profile> {
    const actor = await this.requireActor();
    assert(actor.role === "admin", "Administrator access required");
    return actor;
  }

  private async requireOrgOwner(organizationId: string): Promise<Profile> {
    const actor = await this.requireActor();
    const supabase = this.client();
    const { data } = await supabase
      .from("organizations")
      .select("owner_id")
      .eq("id", organizationId)
      .single();
    assert(
      data && (data.owner_id === actor.id || actor.role === "admin"),
      "Permission denied",
    );
    return actor;
  }

  // -------------------------------------------------------------------------
  // Auth
  // -------------------------------------------------------------------------
  async register(input: RegisterInput): Promise<{ profile: Profile; needsConfirmation: boolean }> {
    const supabase = this.client();
    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          full_name: input.full_name,
          phone: input.phone,
          district: input.district,
          role: input.role,
          language: input.language,
        },
      },
    });
    if (error) throw new Error(error.message);
    assert(data.user, "Could not create account");
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();
    return {
      profile: profile as Profile,
      needsConfirmation: !data.session,
    };
  }

  async login(input: { email: string; password: string }): Promise<Profile> {
    const supabase = this.client();
    const { error } = await supabase.auth.signInWithPassword(input);
    if (error) throw new Error("Invalid email or password");
    return this.requireActor();
  }

  async logout(): Promise<void> {
    await this.client().auth.signOut();
  }

  async requestPasswordReset(email: string): Promise<void> {
    const redirectTo = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/auth/callback?next=/profile`;
    const { error } = await this.client().auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw new Error(error.message);
  }

  async getCurrentUser(): Promise<Profile | null> {
    return this.actor();
  }

  async getUserById(id: string): Promise<Profile | null> {
    const supabase = this.client();
    const { data } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
    return (data as Profile | null) ?? null;
  }

  async listUsers(): Promise<Profile[]> {
    await this.requireAdmin();
    const { data } = await this.client()
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });
    return (data ?? []) as Profile[];
  }

  async changeUserRole(actorId: string, userId: string, role: UserRole): Promise<Profile> {
    await this.requireAdmin();
    const supabase = this.client();
    const { data, error } = await supabase
      .from("profiles")
      .update({ role })
      .eq("id", userId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    await this.audit(actorId, "user.role_change", "profile", userId, { role });
    return data as Profile;
  }

  async updateProfile(userId: string, input: Parameters<Repository["updateProfile"]>[1]): Promise<Profile> {
    const actor = await this.requireActor();
    assert(actor.id === userId, "Cannot edit another user's profile");
    const { data, error } = await this.client()
      .from("profiles")
      .update(input)
      .eq("id", userId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Profile;
  }

  // -------------------------------------------------------------------------
  // Support requests
  // -------------------------------------------------------------------------
  async listPublicRequests(filters?: {
    category?: string;
    district?: string;
  }): Promise<PublicSupportRequest[]> {
    let q = this.client()
      .from("support_requests")
      .select("*")
      .eq("privacy_level", "public")
      .eq("status", "open");
    if (filters?.category) q = q.eq("category", filters.category);
    if (filters?.district) q = q.eq("district", filters.district);
    const { data, error } = await q.order("created_at", { ascending: false }).limit(100);
    if (error) throw new Error(error.message);
    return ((data ?? []) as SupportRequest[]).map(toPublicRequest);
  }

  async listRequestsForUser(userId: string): Promise<SupportRequest[]> {
    const actor = await this.requireActor();
    assert(actor.id === userId, "Cannot view another user's requests");
    const { data } = await this.client()
      .from("support_requests")
      .select("*")
      .eq("requester_id", userId)
      .order("created_at", { ascending: false });
    return (data ?? []) as SupportRequest[];
  }

  async listAllRequests(): Promise<SupportRequest[]> {
    await this.requireAdmin();
    const { data } = await this.client()
      .from("support_requests")
      .select("*")
      .order("created_at", { ascending: false });
    return (data ?? []) as SupportRequest[];
  }

  async getRequest(id: string): Promise<SupportRequest | null> {
    const { data } = await this.client()
      .from("support_requests")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    return (data as SupportRequest | null) ?? null;
  }

  async createRequest(
    userId: string,
    input: Parameters<Repository["createRequest"]>[1],
  ): Promise<SupportRequest> {
    const actor = await this.requireActor();
    assert(actor.id === userId, "Authentication required");
    const { data, error } = await this.client()
      .from("support_requests")
      .insert({ ...input, requester_id: userId })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as SupportRequest;
  }

  async updateRequestStatus(
    actorId: string,
    id: string,
    input: RequestAdminInput,
  ): Promise<SupportRequest> {
    await this.requireAdmin();
    const { data, error } = await this.client()
      .from("support_requests")
      .update({
        status: input.status,
        admin_notes: input.admin_notes ?? null,
        assigned_volunteer_id: input.assigned_volunteer_id ?? null,
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    await this.audit(actorId, "request.status_update", "support_request", id, {
      status: input.status,
    });
    return data as SupportRequest;
  }

  // -------------------------------------------------------------------------
  // Organizations
  // -------------------------------------------------------------------------
  async listVerifiedOrganizations(): Promise<Organization[]> {
    const { data } = await this.client()
      .from("organizations")
      .select("*")
      .eq("verification_status", "verified")
      .order("name");
    return (data ?? []) as Organization[];
  }

  async listAllOrganizations(): Promise<Organization[]> {
    await this.requireAdmin();
    const { data } = await this.client()
      .from("organizations")
      .select("*")
      .order("created_at", { ascending: false });
    return (data ?? []) as Organization[];
  }

  async getOrganizationById(id: string): Promise<Organization | null> {
    const { data } = await this.client()
      .from("organizations")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    return (data as Organization | null) ?? null;
  }

  async getOrganizationByOwner(ownerId: string): Promise<Organization | null> {
    const { data } = await this.client()
      .from("organizations")
      .select("*")
      .eq("owner_id", ownerId)
      .maybeSingle();
    return (data as Organization | null) ?? null;
  }

  async getOrganizationBySlug(slug: string): Promise<Organization | null> {
    const { data } = await this.client()
      .from("organizations")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();
    return (data as Organization | null) ?? null;
  }

  async createOrganization(
    ownerId: string,
    input: Parameters<Repository["createOrganization"]>[1],
  ): Promise<Organization> {
    const actor = await this.requireActor();
    assert(actor.id === ownerId, "Authentication required");
    let slug = slugify(input.name);
    const existing = await this.getOrganizationBySlug(slug);
    if (existing) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    const { data, error } = await this.client()
      .from("organizations")
      .insert({ ...input, owner_id: ownerId, slug })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Organization;
  }

  async updateOrganization(
    actorId: string,
    id: string,
    input: Parameters<Repository["updateOrganization"]>[2],
  ): Promise<Organization> {
    await this.requireOrgOwner(id);
    const { data, error } = await this.client()
      .from("organizations")
      .update(input)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Organization;
  }

  async setOrganizationVerification(
    actorId: string,
    id: string,
    status: VerificationStatus,
    notes?: string | null,
  ): Promise<Organization> {
    await this.requireAdmin();
    const { data, error } = await this.client()
      .from("organizations")
      .update({
        verification_status: status,
        verification_notes: notes ?? null,
        verified_by: status === "verified" ? actorId : null,
        verified_at: status === "verified" ? new Date().toISOString() : null,
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    await this.audit(actorId, "organization.verification", "organization", id, { status });
    return data as Organization;
  }

  // -------------------------------------------------------------------------
  // Initiatives
  // -------------------------------------------------------------------------
  private async hydrateInitiatives(rows: Initiative[]): Promise<InitiativeWithOrganization[]> {
    if (!rows.length) return [];
    const ids = [...new Set(rows.map((r) => r.organization_id))];
    const { data: orgs } = await this.client()
      .from("organizations")
      .select("id, name, slug, district, verification_status, focus_areas")
      .in("id", ids);
    const map = new Map((orgs ?? []).map((o) => [o.id, o]));
    return rows.map((row) => ({
      ...row,
      organization: (map.get(row.organization_id) as InitiativeWithOrganization["organization"]) ?? null,
    }));
  }

  async listPublicInitiatives(filters?: InitiativeFilters): Promise<InitiativeWithOrganization[]> {
    let q = this.client()
      .from("initiatives")
      .select("*")
      .in("status", ["approved", "completed"]);
    if (filters?.category) q = q.eq("category", filters.category);
    if (filters?.district) q = q.eq("district", filters.district);
    if (filters?.q) q = q.or(`title.ilike.%${filters.q}%,summary.ilike.%${filters.q}%`);
    const { data, error } = await q.order("created_at", { ascending: false }).limit(100);
    if (error) throw new Error(error.message);
    return this.hydrateInitiatives((data ?? []) as Initiative[]);
  }

  async listAllInitiatives(): Promise<InitiativeWithOrganization[]> {
    await this.requireAdmin();
    const { data } = await this.client()
      .from("initiatives")
      .select("*")
      .order("created_at", { ascending: false });
    return this.hydrateInitiatives((data ?? []) as Initiative[]);
  }

  async listInitiativesByOrganization(organizationId: string): Promise<Initiative[]> {
    await this.requireOrgOwner(organizationId);
    const { data } = await this.client()
      .from("initiatives")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false });
    return (data ?? []) as Initiative[];
  }

  async getInitiative(id: string): Promise<InitiativeWithOrganization | null> {
    const { data } = await this.client()
      .from("initiatives")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (!data) return null;
    const [hydrated] = await this.hydrateInitiatives([data as Initiative]);
    return hydrated ?? null;
  }

  async createInitiative(
    actorId: string,
    organizationId: string,
    input: Parameters<Repository["createInitiative"]>[2],
  ): Promise<Initiative> {
    await this.requireOrgOwner(organizationId);
    const { submit: _submit, ...fields } = input;
    const { data, error } = await this.client()
      .from("initiatives")
      .insert({ ...fields, organization_id: organizationId, status: "pending_review" })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    await this.audit(actorId, "initiative.create", "initiative", data.id);
    return data as Initiative;
  }

  async updateInitiative(
    actorId: string,
    id: string,
    input: Parameters<Repository["updateInitiative"]>[2],
  ): Promise<Initiative> {
    const actor = await this.requireActor();
    const current = await this.client().from("initiatives").select("organization_id").eq("id", id).single();
    if (current.data) await this.requireOrgOwner(current.data.organization_id);
    assert(actor.role === "admin" || current.data, "Permission denied");
    const { submit: _submit, ...fields } = input;
    const { data, error } = await this.client()
      .from("initiatives")
      .update(fields)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Initiative;
  }

  async setInitiativeStatus(
    actorId: string,
    id: string,
    status: InitiativeStatus,
    notes?: string | null,
  ): Promise<Initiative> {
    await this.requireAdmin();
    const { data, error } = await this.client()
      .from("initiatives")
      .update({
        status,
        admin_notes: notes ?? null,
        reviewed_by: actorId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    await this.audit(actorId, "initiative.review", "initiative", id, { status });
    return data as Initiative;
  }

  // -------------------------------------------------------------------------
  // Progress reports
  // -------------------------------------------------------------------------
  async listUpdates(initiativeId: string, verifiedOnly = false): Promise<InitiativeUpdate[]> {
    let q = this.client()
      .from("initiative_updates")
      .select("*")
      .eq("initiative_id", initiativeId);
    if (verifiedOnly) q = q.eq("verification_status", "verified");
    const { data } = await q.order("created_at", { ascending: false });
    return (data ?? []) as InitiativeUpdate[];
  }

  async listAllUpdates(): Promise<
    Array<InitiativeUpdate & { initiative_title: string; organization_name: string }>
  > {
    await this.requireAdmin();
    const { data } = await this.client()
      .from("initiative_updates")
      .select("*, initiatives(title, organizations(name))")
      .order("created_at", { ascending: false })
      .limit(200);
    return this.mapUpdatesWithContext((data ?? []) as Array<Record<string, unknown>>);
  }

  private mapUpdatesWithContext(
    rows: Array<Record<string, unknown>>,
  ): Array<InitiativeUpdate & { initiative_title: string; organization_name: string }> {
    return rows.map((row) => {
      const initiative = row.initiatives as { title?: string; organizations?: { name?: string } } | null;
      const { initiatives: _ignored, ...update } = row;
      return {
        ...(update as unknown as InitiativeUpdate),
        initiative_title: initiative?.title ?? "Initiative",
        organization_name: initiative?.organizations?.name ?? "Organization",
      };
    });
  }

  async listVerifiedUpdates(): Promise<
    Array<InitiativeUpdate & { initiative_title: string; organization_name: string }>
  > {
    const { data } = await this.client()
      .from("initiative_updates")
      .select("*, initiatives(title, organizations(name))")
      .eq("verification_status", "verified")
      .order("created_at", { ascending: false })
      .limit(100);
    return this.mapUpdatesWithContext((data ?? []) as Array<Record<string, unknown>>);
  }

  async createUpdate(
    actorId: string,
    initiativeId: string,
    input: Parameters<Repository["createUpdate"]>[2],
  ): Promise<InitiativeUpdate> {
    const actor = await this.requireActor();
    const { data, error } = await this.client()
      .from("initiative_updates")
      .insert({ ...input, initiative_id: initiativeId, reported_by: actor.id })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    await this.audit(actorId, "update.create", "initiative_update", data.id);
    return data as InitiativeUpdate;
  }

  async setUpdateVerification(
    actorId: string,
    id: string,
    status: VerificationStatus,
  ): Promise<InitiativeUpdate> {
    await this.requireAdmin();
    const { data, error } = await this.client()
      .from("initiative_updates")
      .update({
        verification_status: status,
        verified_by: status === "verified" ? actorId : null,
        verified_at: status === "verified" ? new Date().toISOString() : null,
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    await this.audit(actorId, "update.verification", "initiative_update", id, { status });
    return data as InitiativeUpdate;
  }

  // -------------------------------------------------------------------------
  // Volunteers
  // -------------------------------------------------------------------------
  async getVolunteerApplication(userId: string): Promise<VolunteerApplication | null> {
    const actor = await this.requireActor();
    assert(actor.id === userId, "Cannot view another user's application");
    const { data } = await this.client()
      .from("volunteer_applications")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    return (data as VolunteerApplication | null) ?? null;
  }

  async listVolunteerApplications(): Promise<VolunteerApplication[]> {
    await this.requireAdmin();
    const { data } = await this.client()
      .from("volunteer_applications")
      .select("*")
      .order("created_at", { ascending: false });
    return (data ?? []) as VolunteerApplication[];
  }

  async submitVolunteerApplication(
    userId: string,
    input: Parameters<Repository["submitVolunteerApplication"]>[1],
  ): Promise<VolunteerApplication> {
    const actor = await this.requireActor();
    assert(actor.id === userId, "Authentication required");
    const { data, error } = await this.client()
      .from("volunteer_applications")
      .insert({ ...input, user_id: userId })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as VolunteerApplication;
  }

  async setVolunteerStatus(
    actorId: string,
    id: string,
    status: VolunteerStatus,
  ): Promise<VolunteerApplication> {
    await this.requireAdmin();
    const { data, error } = await this.client()
      .from("volunteer_applications")
      .update({ status, reviewed_by: actorId, reviewed_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    await this.audit(actorId, "volunteer.review", "volunteer_application", id, { status });
    return data as VolunteerApplication;
  }

  // -------------------------------------------------------------------------
  // Reports, contact, stats, audit
  // -------------------------------------------------------------------------
  async listPublishedReports(): Promise<ImpactReport[]> {
    const { data } = await this.client()
      .from("impact_reports")
      .select("*")
      .eq("published", true)
      .order("created_at", { ascending: false });
    return (data ?? []) as ImpactReport[];
  }

  async listAllReports(): Promise<ImpactReport[]> {
    await this.requireAdmin();
    const { data } = await this.client()
      .from("impact_reports")
      .select("*")
      .order("created_at", { ascending: false });
    return (data ?? []) as ImpactReport[];
  }

  async createReport(
    actorId: string,
    input: Parameters<Repository["createReport"]>[1],
  ): Promise<ImpactReport> {
    await this.requireAdmin();
    const { data, error } = await this.client()
      .from("impact_reports")
      .insert({ ...input, created_by: actorId })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    await this.audit(actorId, "report.create", "impact_report", data.id);
    return data as ImpactReport;
  }

  async setReportPublished(actorId: string, id: string, published: boolean): Promise<ImpactReport> {
    await this.requireAdmin();
    const { data, error } = await this.client()
      .from("impact_reports")
      .update({ published })
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    await this.audit(actorId, "report.publish", "impact_report", id, { published });
    return data as ImpactReport;
  }

  async createContactMessage(input: Parameters<Repository["createContactMessage"]>[0]): Promise<ContactMessage> {
    const { data, error } = await this.client().from("contact_messages").insert(input).select("*").single();
    if (error) throw new Error(error.message);
    return data as ContactMessage;
  }

  async getStats(): Promise<PlatformStats> {
    const supabase = this.client();
    const [orgs, inits, requests, updates] = await Promise.all([
      supabase.from("organizations").select("id", { count: "exact" }).eq("verification_status", "verified"),
      supabase.from("initiatives").select("id, target_beneficiaries").in("status", ["approved", "completed"]),
      supabase.from("support_requests").select("id", { count: "exact" }).eq("status", "open"),
      supabase.from("initiative_updates").select("id", { count: "exact" }).eq("verification_status", "verified"),
    ]);
    return {
      verifiedOrganizations: orgs.count ?? 0,
      approvedInitiatives: inits.data?.length ?? 0,
      openRequests: requests.count ?? 0,
      verifiedReports: updates.count ?? 0,
      beneficiariesReached: (inits.data ?? []).reduce(
        (sum, i) => sum + Number(i.target_beneficiaries ?? 0),
        0,
      ),
    };
  }

  async audit(
    actorId: string | null,
    action: string,
    entityType: string,
    entityId?: string | null,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    await this.client().from("audit_logs").insert({
      actor_id: actorId,
      action,
      entity_type: entityType,
      entity_id: entityId ?? null,
      metadata: metadata ?? {},
    });
  }

  async listAuditLogs(): Promise<AuditLog[]> {
    await this.requireAdmin();
    const { data } = await this.client()
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    return (data ?? []) as AuditLog[];
  }
}
