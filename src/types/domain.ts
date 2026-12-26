export const ROLES = ["user", "volunteer", "organization", "admin"] as const;
export type UserRole = (typeof ROLES)[number];

export const REQUEST_CATEGORIES = [
  "education",
  "community",
  "emergency",
  "accessibility",
  "basic_needs",
] as const;
export type RequestCategory = (typeof REQUEST_CATEGORIES)[number];

export const REQUEST_URGENCIES = ["low", "medium", "high", "critical"] as const;
export type RequestUrgency = (typeof REQUEST_URGENCIES)[number];

export const REQUEST_STATUSES = [
  "open",
  "in_review",
  "matched",
  "fulfilled",
  "closed",
] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const PRIVACY_LEVELS = ["public", "limited", "private"] as const;
export type PrivacyLevel = (typeof PRIVACY_LEVELS)[number];

export const VERIFICATION_STATUSES = ["pending", "verified", "rejected"] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const INITIATIVE_CATEGORIES = [
  "education",
  "health",
  "environment",
  "livelihood",
  "community",
  "emergency",
  "accessibility",
] as const;
export type InitiativeCategory = (typeof INITIATIVE_CATEGORIES)[number];

export const INITIATIVE_STATUSES = [
  "draft",
  "pending_review",
  "approved",
  "rejected",
  "completed",
] as const;
export type InitiativeStatus = (typeof INITIATIVE_STATUSES)[number];

export const AVAILABILITY_TYPES = [
  "weekdays",
  "weekends",
  "flexible",
  "emergency",
] as const;
export type AvailabilityType = (typeof AVAILABILITY_TYPES)[number];

export const VOLUNTEER_STATUSES = ["pending", "approved", "declined"] as const;
export type VolunteerStatus = (typeof VOLUNTEER_STATUSES)[number];

export type Language = "en" | "ta";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  district: string;
  language: Language;
  role: UserRole;
  bio: string | null;
  skills: string[];
  avatar_url: string | null;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Organization {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  registration_number: string | null;
  description: string;
  focus_areas: string[];
  district: string;
  address: string | null;
  contact_email: string;
  contact_phone: string | null;
  website: string | null;
  verification_status: VerificationStatus;
  verification_notes: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupportRequest {
  id: string;
  requester_id: string;
  title: string;
  description: string;
  category: RequestCategory;
  urgency: RequestUrgency;
  district: string;
  location_detail: string | null;
  needed_by: string | null;
  status: RequestStatus;
  privacy_level: PrivacyLevel;
  assigned_volunteer_id: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface VolunteerApplication {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string;
  district: string;
  areas_of_interest: string[];
  availability: AvailabilityType;
  skills: string;
  motivation: string;
  status: VolunteerStatus;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Initiative {
  id: string;
  organization_id: string;
  title: string;
  summary: string;
  description: string;
  category: InitiativeCategory;
  district: string;
  location_detail: string | null;
  target_beneficiaries: number;
  start_date: string | null;
  end_date: string | null;
  status: InitiativeStatus;
  admin_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface InitiativeUpdate {
  id: string;
  initiative_id: string;
  title: string;
  body: string;
  progress_percent: number;
  reported_by: string;
  verification_status: VerificationStatus;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ImpactReport {
  id: string;
  title: string;
  summary: string;
  period_label: string;
  district: string;
  metrics: Record<string, string | number>;
  published: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "new" | "in_progress" | "resolved";
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

/** Public-safe view of a support request: contact and location details are stripped. */
export interface PublicSupportRequest {
  id: string;
  title: string;
  description: string;
  category: RequestCategory;
  urgency: RequestUrgency;
  district: string;
  status: RequestStatus;
  privacy_level: PrivacyLevel;
  created_at: string;
}

export interface InitiativeWithOrganization extends Initiative {
  organization: Pick<
    Organization,
    "id" | "name" | "slug" | "district" | "verification_status" | "focus_areas"
  > | null;
}

export interface PlatformStats {
  verifiedOrganizations: number;
  approvedInitiatives: number;
  openRequests: number;
  verifiedReports: number;
  beneficiariesReached: number;
}
