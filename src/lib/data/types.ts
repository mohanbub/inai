import type { z } from "zod";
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
  RequestStatus,
} from "@/types/domain";
import type {
  contactSchema,
  impactReportSchema,
  initiativeSchema,
  initiativeUpdateSchema,
  organizationSchema,
  profileSchema,
  registerSchema,
  supportRequestSchema,
  volunteerApplicationSchema,
} from "@/lib/validation";

export type RegisterInput = z.infer<typeof registerSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type SupportRequestInput = z.infer<typeof supportRequestSchema>;
export type OrganizationInput = z.infer<typeof organizationSchema>;
export type InitiativeInput = z.infer<typeof initiativeSchema>;
export type InitiativeUpdateInput = z.infer<typeof initiativeUpdateSchema>;
export type VolunteerApplicationInput = z.infer<typeof volunteerApplicationSchema>;
export type ImpactReportInput = z.infer<typeof impactReportSchema>;
export type ContactInput = z.infer<typeof contactSchema>;

export interface RequestAdminInput {
  status: RequestStatus;
  admin_notes?: string | null;
  assigned_volunteer_id?: string | null;
}

export interface InitiativeFilters {
  category?: string;
  district?: string;
  q?: string;
}

export interface Repository {
  readonly mode: "supabase" | "local";

  // Auth & users
  register(input: RegisterInput): Promise<{ profile: Profile; needsConfirmation: boolean }>;
  login(input: { email: string; password: string }): Promise<Profile>;
  logout(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  getCurrentUser(): Promise<Profile | null>;
  getUserById(id: string): Promise<Profile | null>;
  listUsers(): Promise<Profile[]>;
  changeUserRole(actorId: string, userId: string, role: UserRole): Promise<Profile>;
  updateProfile(userId: string, input: ProfileInput): Promise<Profile>;

  // Support requests
  listPublicRequests(filters?: { category?: string; district?: string }): Promise<PublicSupportRequest[]>;
  listRequestsForUser(userId: string): Promise<SupportRequest[]>;
  listAllRequests(): Promise<SupportRequest[]>;
  getRequest(id: string): Promise<SupportRequest | null>;
  createRequest(userId: string, input: SupportRequestInput): Promise<SupportRequest>;
  updateRequestStatus(actorId: string, id: string, input: RequestAdminInput): Promise<SupportRequest>;

  // Organizations
  listVerifiedOrganizations(): Promise<Organization[]>;
  listAllOrganizations(): Promise<Organization[]>;
  getOrganizationById(id: string): Promise<Organization | null>;
  getOrganizationByOwner(ownerId: string): Promise<Organization | null>;
  getOrganizationBySlug(slug: string): Promise<Organization | null>;
  createOrganization(ownerId: string, input: OrganizationInput): Promise<Organization>;
  updateOrganization(actorId: string, id: string, input: OrganizationInput): Promise<Organization>;
  setOrganizationVerification(
    actorId: string,
    id: string,
    status: VerificationStatus,
    notes?: string | null,
  ): Promise<Organization>;

  // Initiatives
  listPublicInitiatives(filters?: InitiativeFilters): Promise<InitiativeWithOrganization[]>;
  listAllInitiatives(): Promise<InitiativeWithOrganization[]>;
  listInitiativesByOrganization(organizationId: string): Promise<Initiative[]>;
  getInitiative(id: string): Promise<InitiativeWithOrganization | null>;
  createInitiative(actorId: string, organizationId: string, input: InitiativeInput): Promise<Initiative>;

  updateInitiative(actorId: string, id: string, input: InitiativeInput): Promise<Initiative>;
  setInitiativeStatus(
    actorId: string,
    id: string,
    status: InitiativeStatus,
    notes?: string | null,
  ): Promise<Initiative>;

  // Progress reports
  listUpdates(initiativeId: string, verifiedOnly?: boolean): Promise<InitiativeUpdate[]>;
  listAllUpdates(): Promise<
    Array<InitiativeUpdate & { initiative_title: string; organization_name: string }>
  >;
  listVerifiedUpdates(): Promise<
    Array<InitiativeUpdate & { initiative_title: string; organization_name: string }>
  >;
  createUpdate(
    actorId: string,
    initiativeId: string,
    input: InitiativeUpdateInput,
  ): Promise<InitiativeUpdate>;
  setUpdateVerification(
    actorId: string,
    id: string,
    status: VerificationStatus,
  ): Promise<InitiativeUpdate>;

  // Volunteers
  getVolunteerApplication(userId: string): Promise<VolunteerApplication | null>;
  listVolunteerApplications(): Promise<VolunteerApplication[]>;
  submitVolunteerApplication(
    userId: string,
    input: VolunteerApplicationInput,
  ): Promise<VolunteerApplication>;
  setVolunteerStatus(
    actorId: string,
    id: string,
    status: VolunteerStatus,
  ): Promise<VolunteerApplication>;

  // Reports, contact, stats, audit
  listPublishedReports(): Promise<ImpactReport[]>;
  listAllReports(): Promise<ImpactReport[]>;
  createReport(actorId: string, input: ImpactReportInput): Promise<ImpactReport>;
  setReportPublished(actorId: string, id: string, published: boolean): Promise<ImpactReport>;
  createContactMessage(input: ContactInput): Promise<ContactMessage>;
  getStats(): Promise<PlatformStats>;
  audit(
    actorId: string | null,
    action: string,
    entityType: string,
    entityId?: string | null,
    metadata?: Record<string, unknown>,
  ): Promise<void>;
  listAuditLogs(): Promise<AuditLog[]>;
}
