import { cookies } from "next/headers";
import { slugify, toPublicRequest } from "@/lib/utils";
import {
  newId,
  SESSION_COOKIE,
  signSession,
  verifyPassword,
  verifySession,
  withStore,
  type LocalStore,
} from "./local-store";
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
import type { Repository, RequestAdminInput, InitiativeFilters, RegisterInput } from "./types";

function assert(condition: unknown, message = "Permission denied"): asserts condition {
  if (!condition) throw new Error(message);
}

function byId<T extends { id: string }>(items: T[], id: string, label: string): T {
  const found = items.find((item) => item.id === id);
  assert(found, `${label} not found`);
  return found;
}

function recordAudit(
  store: LocalStore,
  actorId: string | null,
  action: string,
  entityType: string,
  entityId?: string | null,
  metadata: Record<string, unknown> = {},
) {
  store.audit_logs.unshift({
    id: newId(),
    actor_id: actorId,
    action,
    entity_type: entityType,
    entity_id: entityId ?? null,
    metadata,
    created_at: new Date().toISOString(),
  });
}

export class LocalRepository implements Repository {
  readonly mode = "local" as const;

  private async actorId(): Promise<string | null> {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    return verifySession(token);
  }

  private async requireActor(): Promise<{ actorId: string; store: LocalStore }> {
    const id = await this.actorId();
    assert(id, "Authentication required");
    return { actorId: id, store: {} as LocalStore };
  }

  private async requireAdmin(): Promise<{ actorId: string; store: LocalStore }> {
    const { actorId } = await this.requireActor();
    let role: UserRole | undefined;
    await withStore((store) => {
      role = byId(store.profiles, actorId, "Profile").role;
      return true;
    });
    assert(role === "admin", "Administrator access required");
    return { actorId, store: {} as LocalStore };
  }

  private async requireOrgOwner(organizationId: string): Promise<string> {
    const { actorId } = await this.requireActor();
    await withStore((store) => {
      const org = byId(store.organizations, organizationId, "Organization");
      assert(org.owner_id === actorId || byId(store.profiles, actorId, "Profile").role === "admin");
      return true;
    });
    return actorId;
  }

  // -------------------------------------------------------------------------
  // Auth
  // -------------------------------------------------------------------------
  async register(input: RegisterInput): Promise<{ profile: Profile; needsConfirmation: boolean }> {
    const now = new Date().toISOString();
    const id = newId();
    const { hashPassword } = await import("./local-store");
    const { salt, hash } = hashPassword(input.password);
    const profile = await withStore((store) => {
      assert(
        !store.users.some((u) => u.email.toLowerCase() === input.email),
        "An account with this email already exists",
      );
      store.users.push({ id, email: input.email, password_salt: salt, password_hash: hash });
      const created: Profile = {
        id,
        full_name: input.full_name,
        email: input.email,
        phone: input.phone ?? null,
        district: input.district,
        language: input.language,
        role: input.role,
        bio: null,
        skills: [],
        avatar_url: null,
        is_verified: false,
        created_at: now,
        updated_at: now,
      };
      store.profiles.push(created);
      recordAudit(store, id, "auth.register", "profile", id);
      return created;
    });
    (await cookies()).set(SESSION_COOKIE, signSession(id), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return { profile, needsConfirmation: false };
  }

  async login(input: { email: string; password: string }): Promise<Profile> {
    const result = await withStore((store) => {
      const user = store.users.find((u) => u.email.toLowerCase() === input.email.toLowerCase());
      assert(user && verifyPassword(input.password, user.password_salt, user.password_hash), "Invalid email or password");
      const profile = store.profiles.find((p) => p.id === user.id);
      assert(profile, "Profile not found");
      return profile;
    });
    (await cookies()).set(SESSION_COOKIE, signSession(result.id), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return result;
  }

  async logout(): Promise<void> {
    (await cookies()).delete(SESSION_COOKIE);
  }

  async requestPasswordReset(_email: string): Promise<void> {
    // In local mode there is no email provider; no account enumeration occurs.
  }

  async getCurrentUser(): Promise<Profile | null> {
    const id = await this.actorId();
    if (!id) return null;
    return withStore((store) => store.profiles.find((p) => p.id === id) ?? null);
  }

  async getUserById(id: string): Promise<Profile | null> {
    return withStore((store) => store.profiles.find((p) => p.id === id) ?? null);
  }

  async listUsers(): Promise<Profile[]> {
    await this.requireAdmin();
    return withStore((store) => [...store.profiles].sort((a, b) => b.created_at.localeCompare(a.created_at)));
  }

  async changeUserRole(actorId: string, userId: string, role: UserRole): Promise<Profile> {
    await this.requireAdmin();
    return withStore((store) => {
      const profile = byId(store.profiles, userId, "Profile");
      assert(profile.role !== "admin" || role === "admin", "Cannot demote an administrator");
      profile.role = role;
      profile.updated_at = new Date().toISOString();
      recordAudit(store, actorId, "user.role_change", "profile", userId, { role });
      return profile;
    });
  }

  async updateProfile(userId: string, input: {
    full_name: string;
    phone: string | null;
    district: string;
    language: "en" | "ta";
    bio: string | null;
    skills: string[];
  }): Promise<Profile> {
    const actorId = await this.actorId();
    assert(actorId === userId, "Cannot edit another user's profile");
    return withStore((store) => {
      const profile = byId(store.profiles, userId, "Profile");
      Object.assign(profile, input, { updated_at: new Date().toISOString() });
      return profile;
    });
  }

  // -------------------------------------------------------------------------
  // Support requests
  // -------------------------------------------------------------------------
  async listPublicRequests(filters?: {
    category?: string;
    district?: string;
  }): Promise<PublicSupportRequest[]> {
    return withStore((store) =>
      store.support_requests
        .filter(
          (r) =>
            r.privacy_level === "public" &&
            r.status === "open" &&
            (!filters?.category || r.category === filters.category) &&
            (!filters?.district || r.district === filters.district),
        )
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map(toPublicRequest),
    );
  }

  async listRequestsForUser(userId: string): Promise<SupportRequest[]> {
    const actorId = await this.actorId();
    assert(actorId === userId, "Cannot view another user's requests");
    return withStore((store) =>
      store.support_requests
        .filter((r) => r.requester_id === userId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    );
  }

  async listAllRequests(): Promise<SupportRequest[]> {
    await this.requireAdmin();
    return withStore((store) =>
      [...store.support_requests].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    );
  }

  async getRequest(id: string): Promise<SupportRequest | null> {
    const actorId = await this.actorId();
    return withStore((store) => {
      const request = store.support_requests.find((r) => r.id === id);
      if (!request) return null;
      const isAdmin = store.profiles.find((p) => p.id === actorId)?.role === "admin";
      const allowed =
        isAdmin ||
        request.requester_id === actorId ||
        request.assigned_volunteer_id === actorId ||
        (request.privacy_level === "public" && request.status === "open");
      return allowed ? request : null;
    });
  }

  async createRequest(userId: string, input: {
    title: string;
    description: string;
    category: SupportRequest["category"];
    urgency: SupportRequest["urgency"];
    district: string;
    location_detail: string | null;
    needed_by: string | null;
    privacy_level: SupportRequest["privacy_level"];
  }): Promise<SupportRequest> {
    const actorId = await this.actorId();
    assert(actorId === userId, "Authentication required");
    const now = new Date().toISOString();
    return withStore((store) => {
      const request: SupportRequest = {
        id: newId(),
        requester_id: userId,
        ...input,
        status: "open",
        assigned_volunteer_id: null,
        admin_notes: null,
        created_at: now,
        updated_at: now,
      };
      store.support_requests.unshift(request);
      recordAudit(store, userId, "request.create", "support_request", request.id);
      return request;
    });
  }

  async updateRequestStatus(
    actorId: string,
    id: string,
    input: RequestAdminInput,
  ): Promise<SupportRequest> {
    await this.requireAdmin();
    return withStore((store) => {
      const request = byId(store.support_requests, id, "Support request");
      request.status = input.status;
      request.admin_notes = input.admin_notes ?? null;
      request.assigned_volunteer_id = input.assigned_volunteer_id ?? null;
      request.updated_at = new Date().toISOString();
      recordAudit(store, actorId, "request.status_update", "support_request", id, {
        status: input.status,
      });
      return request;
    });
  }

  // -------------------------------------------------------------------------
  // Organizations
  // -------------------------------------------------------------------------
  async listVerifiedOrganizations(): Promise<Organization[]> {
    return withStore((store) =>
      store.organizations
        .filter((o) => o.verification_status === "verified")
        .sort((a, b) => a.name.localeCompare(b.name)),
    );
  }

  async listAllOrganizations(): Promise<Organization[]> {
    await this.requireAdmin();
    return withStore((store) =>
      [...store.organizations].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    );
  }

  async getOrganizationById(id: string): Promise<Organization | null> {
    return withStore((store) => store.organizations.find((o) => o.id === id) ?? null);
  }

  async getOrganizationByOwner(ownerId: string): Promise<Organization | null> {
    return withStore((store) => store.organizations.find((o) => o.owner_id === ownerId) ?? null);
  }

  async getOrganizationBySlug(slug: string): Promise<Organization | null> {
    return withStore((store) => store.organizations.find((o) => o.slug === slug) ?? null);
  }

  async createOrganization(ownerId: string, input: {
    name: string;
    registration_number: string | null;
    description: string;
    focus_areas: string[];
    district: string;
    address: string | null;
    contact_email: string;
    contact_phone: string | null;
    website: string | null;
  }): Promise<Organization> {
    const actorId = await this.actorId();
    assert(actorId === ownerId, "Authentication required");
    const now = new Date().toISOString();
    return withStore((store) => {
      assert(!store.organizations.some((o) => o.owner_id === ownerId), "Organization already exists for this account");
      let slug = slugify(input.name);
      if (store.organizations.some((o) => o.slug === slug)) slug = `${slug}-${newId().slice(0, 4)}`;
      const org: Organization = {
        id: newId(),
        owner_id: ownerId,
        slug,
        ...input,
        verification_status: "pending",
        verification_notes: null,
        verified_by: null,
        verified_at: null,
        created_at: now,
        updated_at: now,
      };
      store.organizations.push(org);
      recordAudit(store, ownerId, "organization.create", "organization", org.id);
      return org;
    });
  }

  async updateOrganization(actorId: string, id: string, input: Parameters<Repository["updateOrganization"]>[2]): Promise<Organization> {
    const admin = await this.actorId().then(async (uid) =>
      uid ? withStore((s) => s.profiles.find((p) => p.id === uid)?.role === "admin") : false,
    );
    return withStore((store) => {
      const org = byId(store.organizations, id, "Organization");
      assert(org.owner_id === actorId || admin, "Permission denied");
      Object.assign(org, input, { updated_at: new Date().toISOString() });
      return org;
    });
  }

  async setOrganizationVerification(
    actorId: string,
    id: string,
    status: VerificationStatus,
    notes?: string | null,
  ): Promise<Organization> {
    await this.requireAdmin();
    return withStore((store) => {
      const org = byId(store.organizations, id, "Organization");
      org.verification_status = status;
      org.verification_notes = notes ?? null;
      org.verified_by = status === "verified" ? actorId : null;
      org.verified_at = status === "verified" ? new Date().toISOString() : null;
      org.updated_at = new Date().toISOString();
      if (status === "verified") {
        const owner = store.profiles.find((p) => p.id === org.owner_id);
        if (owner) owner.is_verified = true;
      }
      recordAudit(store, actorId, "organization.verification", "organization", id, { status });
      return org;
    });
  }

  // -------------------------------------------------------------------------
  // Initiatives
  // -------------------------------------------------------------------------
  private hydrateInitiative(store: LocalStore, initiative: Initiative): InitiativeWithOrganization {
    const org = store.organizations.find((o) => o.id === initiative.organization_id) ?? null;
    return {
      ...initiative,
      organization: org
        ? {
            id: org.id,
            name: org.name,
            slug: org.slug,
            district: org.district,
            verification_status: org.verification_status,
            focus_areas: org.focus_areas,
          }
        : null,
    };
  }

  async listPublicInitiatives(filters?: InitiativeFilters): Promise<InitiativeWithOrganization[]> {
    return withStore((store) =>
      store.initiatives
        .filter(
          (i) =>
            (i.status === "approved" || i.status === "completed") &&
            (!filters?.category || i.category === filters.category) &&
            (!filters?.district || i.district === filters.district) &&
            (!filters?.q ||
              `${i.title} ${i.summary}`.toLowerCase().includes(filters.q.toLowerCase())),
        )
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((i) => this.hydrateInitiative(store, i)),
    );
  }

  async listAllInitiatives(): Promise<InitiativeWithOrganization[]> {
    await this.requireAdmin();
    return withStore((store) =>
      [...store.initiatives]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((i) => this.hydrateInitiative(store, i)),
    );
  }

  async listInitiativesByOrganization(organizationId: string): Promise<Initiative[]> {
    const actorId = await this.actorId();
    return withStore((store) => {
      const org = byId(store.organizations, organizationId, "Organization");
      assert(org.owner_id === actorId || store.profiles.find((p) => p.id === actorId)?.role === "admin");
      return store.initiatives
        .filter((i) => i.organization_id === organizationId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    });
  }

  async getInitiative(id: string): Promise<InitiativeWithOrganization | null> {
    const actorId = await this.actorId();
    return withStore((store) => {
      const initiative = store.initiatives.find((i) => i.id === id);
      if (!initiative) return null;
      const org = store.organizations.find((o) => o.id === initiative.organization_id);
      const isPublic = initiative.status === "approved" || initiative.status === "completed";
      const isOwner = org?.owner_id === actorId;
      const isAdmin = store.profiles.find((p) => p.id === actorId)?.role === "admin";
      if (!isPublic && !isOwner && !isAdmin) return null;
      return this.hydrateInitiative(store, initiative);
    });
  }

  async createInitiative(
    actorId: string,
    organizationId: string,
    input: Parameters<Repository["createInitiative"]>[2],
  ): Promise<Initiative> {
    await this.requireOrgOwner(organizationId);
    const now = new Date().toISOString();
    return withStore((store) => {
      const org = byId(store.organizations, organizationId, "Organization");
      assert(org.verification_status === "verified", "Organization must be verified before proposing initiatives");
      const { submit: _submit, ...fields } = input;
      const initiative: Initiative = {
        id: newId(),
        organization_id: organizationId,
        ...fields,
        target_beneficiaries: Number(input.target_beneficiaries),
        status: "pending_review",
        admin_notes: null,
        reviewed_by: null,
        reviewed_at: null,
        created_at: now,
        updated_at: now,
      };
      store.initiatives.unshift(initiative);
      recordAudit(store, actorId, "initiative.create", "initiative", initiative.id);
      return initiative;
    });
  }

  async updateInitiative(
    actorId: string,
    id: string,
    input: Parameters<Repository["updateInitiative"]>[2],
  ): Promise<Initiative> {
    const isAdmin = await this.actorId().then(async (uid) =>
      uid ? withStore((s) => s.profiles.find((p) => p.id === uid)?.role === "admin") : false,
    );
    return withStore((store) => {
      const initiative = byId(store.initiatives, id, "Initiative");
      const org = byId(store.organizations, initiative.organization_id, "Organization");
      assert(org.owner_id === actorId || isAdmin, "Permission denied");
      assert(initiative.status !== "approved", "Approved initiatives cannot be edited directly");
      const { submit: _submit, ...fields } = input;
      Object.assign(initiative, fields, {
        target_beneficiaries: Number(input.target_beneficiaries),
        updated_at: new Date().toISOString(),
      });
      return initiative;
    });
  }

  async setInitiativeStatus(
    actorId: string,
    id: string,
    status: InitiativeStatus,
    notes?: string | null,
  ): Promise<Initiative> {
    await this.requireAdmin();
    return withStore((store) => {
      const initiative = byId(store.initiatives, id, "Initiative");
      initiative.status = status;
      initiative.admin_notes = notes ?? null;
      initiative.reviewed_by = actorId;
      initiative.reviewed_at = new Date().toISOString();
      initiative.updated_at = new Date().toISOString();
      recordAudit(store, actorId, "initiative.review", "initiative", id, { status });
      return initiative;
    });
  }

  // -------------------------------------------------------------------------
  // Progress reports
  // -------------------------------------------------------------------------
  async listUpdates(initiativeId: string, verifiedOnly = false): Promise<InitiativeUpdate[]> {
    const actorId = await this.actorId();
    return withStore((store) => {
      const initiative = store.initiatives.find((i) => i.id === initiativeId);
      const org = initiative ? store.organizations.find((o) => o.id === initiative.organization_id) : null;
      const isAdmin = store.profiles.find((p) => p.id === actorId)?.role === "admin";
      const isOwner = org?.owner_id === actorId;
      return store.initiative_updates
        .filter(
          (u) =>
            u.initiative_id === initiativeId &&
            (verifiedOnly || isAdmin || isOwner || u.verification_status === "verified"),
        )
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    });
  }

  async listAllUpdates(): Promise<
    Array<InitiativeUpdate & { initiative_title: string; organization_name: string }>
  > {
    await this.requireAdmin();
    return withStore((store) =>
      [...store.initiative_updates]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((u) => {
          const initiative = store.initiatives.find((i) => i.id === u.initiative_id);
          const org = initiative
            ? store.organizations.find((o) => o.id === initiative.organization_id)
            : null;
          return {
            ...u,
            initiative_title: initiative?.title ?? "Initiative",
            organization_name: org?.name ?? "Organization",
          };
        }),
    );
  }

  async listVerifiedUpdates(): Promise<
    Array<InitiativeUpdate & { initiative_title: string; organization_name: string }>
  > {
    return withStore((store) =>
      store.initiative_updates
        .filter((u) => u.verification_status === "verified")
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((u) => {
          const initiative = store.initiatives.find((i) => i.id === u.initiative_id);
          const org = initiative
            ? store.organizations.find((o) => o.id === initiative.organization_id)
            : null;
          return {
            ...u,
            initiative_title: initiative?.title ?? "Initiative",
            organization_name: org?.name ?? "Organization",
          };
        }),
    );
  }

  async createUpdate(
    actorId: string,
    initiativeId: string,
    input: { title: string; body: string; progress_percent: number },
  ): Promise<InitiativeUpdate> {
    const now = new Date().toISOString();
    return withStore((store) => {
      const initiative = byId(store.initiatives, initiativeId, "Initiative");
      const org = byId(store.organizations, initiative.organization_id, "Organization");
      assert(org.owner_id === actorId, "Only the organization owner can submit progress reports");
      const update: InitiativeUpdate = {
        id: newId(),
        initiative_id: initiativeId,
        ...input,
        reported_by: actorId,
        verification_status: "pending",
        verified_by: null,
        verified_at: null,
        created_at: now,
        updated_at: now,
      };
      store.initiative_updates.unshift(update);
      recordAudit(store, actorId, "update.create", "initiative_update", update.id);
      return update;
    });
  }

  async setUpdateVerification(
    actorId: string,
    id: string,
    status: VerificationStatus,
  ): Promise<InitiativeUpdate> {
    await this.requireAdmin();
    return withStore((store) => {
      const update = byId(store.initiative_updates, id, "Progress report");
      update.verification_status = status;
      update.verified_by = status === "verified" ? actorId : null;
      update.verified_at = status === "verified" ? new Date().toISOString() : null;
      update.updated_at = new Date().toISOString();
      recordAudit(store, actorId, "update.verification", "initiative_update", id, { status });
      return update;
    });
  }

  // -------------------------------------------------------------------------
  // Volunteers
  // -------------------------------------------------------------------------
  async getVolunteerApplication(userId: string): Promise<VolunteerApplication | null> {
    const actorId = await this.actorId();
    assert(actorId === userId, "Cannot view another user's application");
    return withStore((store) =>
      store.volunteer_applications.find((v) => v.user_id === userId) ?? null,
    );
  }

  async listVolunteerApplications(): Promise<VolunteerApplication[]> {
    await this.requireAdmin();
    return withStore((store) =>
      [...store.volunteer_applications].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    );
  }

  async submitVolunteerApplication(userId: string, input: {
    full_name: string;
    email: string;
    phone: string;
    district: string;
    areas_of_interest: string[];
    availability: VolunteerApplication["availability"];
    skills: string;
    motivation: string;
  }): Promise<VolunteerApplication> {
    const actorId = await this.actorId();
    assert(actorId === userId, "Authentication required");
    const now = new Date().toISOString();
    return withStore((store) => {
      const existing = store.volunteer_applications.find((v) => v.user_id === userId);
      assert(!existing, "You have already submitted a volunteer application");
      const application: VolunteerApplication = {
        id: newId(),
        user_id: userId,
        ...input,
        status: "pending",
        reviewed_by: null,
        reviewed_at: null,
        created_at: now,
        updated_at: now,
      };
      store.volunteer_applications.unshift(application);
      recordAudit(store, userId, "volunteer.apply", "volunteer_application", application.id);
      return application;
    });
  }

  async setVolunteerStatus(
    actorId: string,
    id: string,
    status: VolunteerStatus,
  ): Promise<VolunteerApplication> {
    await this.requireAdmin();
    return withStore((store) => {
      const application = byId(store.volunteer_applications, id, "Volunteer application");
      application.status = status;
      application.reviewed_by = actorId;
      application.reviewed_at = new Date().toISOString();
      application.updated_at = new Date().toISOString();
      recordAudit(store, actorId, "volunteer.review", "volunteer_application", id, { status });
      return application;
    });
  }

  // -------------------------------------------------------------------------
  // Reports, contact, stats, audit
  // -------------------------------------------------------------------------
  async listPublishedReports(): Promise<ImpactReport[]> {
    return withStore((store) =>
      store.impact_reports
        .filter((r) => r.published)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    );
  }

  async listAllReports(): Promise<ImpactReport[]> {
    await this.requireAdmin();
    return withStore((store) =>
      [...store.impact_reports].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    );
  }

  async createReport(actorId: string, input: {
    title: string;
    summary: string;
    period_label: string;
    district: string;
    metrics: Record<string, string | number>;
    published: boolean;
  }): Promise<ImpactReport> {
    await this.requireAdmin();
    const now = new Date().toISOString();
    return withStore((store) => {
      const report: ImpactReport = {
        id: newId(),
        ...input,
        created_by: actorId,
        created_at: now,
        updated_at: now,
      };
      store.impact_reports.unshift(report);
      recordAudit(store, actorId, "report.create", "impact_report", report.id);
      return report;
    });
  }

  async setReportPublished(actorId: string, id: string, published: boolean): Promise<ImpactReport> {
    await this.requireAdmin();
    return withStore((store) => {
      const report = byId(store.impact_reports, id, "Impact report");
      report.published = published;
      report.updated_at = new Date().toISOString();
      recordAudit(store, actorId, "report.publish", "impact_report", id, { published });
      return report;
    });
  }

  async createContactMessage(input: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<ContactMessage> {
    return withStore((store) => {
      const record: ContactMessage = {
        id: newId(),
        ...input,
        status: "new",
        created_at: new Date().toISOString(),
      };
      store.contact_messages.unshift(record);
      return record;
    });
  }

  async getStats(): Promise<PlatformStats> {
    return withStore((store) => {
      const beneficiarySum = store.initiatives
        .filter((i) => i.status === "approved" || i.status === "completed")
        .reduce((sum, i) => sum + Number(i.target_beneficiaries || 0), 0);
      return {
        verifiedOrganizations: store.organizations.filter((o) => o.verification_status === "verified").length,
        approvedInitiatives: store.initiatives.filter((i) => i.status === "approved" || i.status === "completed").length,
        openRequests: store.support_requests.filter((r) => r.status === "open").length,
        verifiedReports: store.initiative_updates.filter((u) => u.verification_status === "verified").length,
        beneficiariesReached: beneficiarySum,
      };
    });
  }

  async audit(
    actorId: string | null,
    action: string,
    entityType: string,
    entityId?: string | null,
    metadata?: Record<string, unknown>,
  ): Promise<void> {
    await withStore((store) => recordAudit(store, actorId, action, entityType, entityId, metadata));
  }

  async listAuditLogs(): Promise<AuditLog[]> {
    await this.requireAdmin();
    return withStore((store) => [...store.audit_logs].slice(0, 200));
  }
}
