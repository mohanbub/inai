export type UserRole = "user" | "organization" | "admin";
export type Locale = "en" | "ta";

export type Profile = {
  id: string;
  full_name: string;
  phone: string | null;
  city: string | null;
  locale: Locale;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
};

export type OrganizationStatus = "pending" | "verified" | "suspended";

export type Organization = {
  id: string;
  owner_id: string;
  name: string;
  registration_number: string | null;
  description: string;
  website: string | null;
  contact_email: string;
  contact_phone: string;
  city: string;
  district: string;
  logo_url: string | null;
  status: OrganizationStatus;
  verified_at: string | null;
  is_demo: boolean;
  created_at: string;
};

export type Category = {
  id: string;
  slug: string;
  name_en: string;
  name_ta: string;
  description_en: string;
  description_ta: string;
  icon: string;
  sort_order: number;
};

export type InitiativeStatus = "pending" | "published" | "rejected" | "archived" | "completed";

export type Initiative = {
  id: string;
  slug: string;
  title_en: string;
  title_ta: string;
  summary_en: string;
  summary_ta: string;
  description_en: string;
  description_ta: string;
  category_id: string;
  organization_id: string | null;
  created_by: string;
  location_city: string;
  location_district: string;
  state: string;
  status: InitiativeStatus;
  goal_amount: string | number;
  beneficiaries_target: number | null;
  donations_enabled: boolean;
  cover_image_url: string | null;
  is_demo: boolean;
  review_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  published_at: string | null;
  created_at: string;
};

export type FundingSummary = {
  initiative_id: string;
  verified_amount: string | number;
  verified_donations: number;
  open_pledges: number;
};

export type SupportRequestStatus =
  | "submitted"
  | "under_review"
  | "info_requested"
  | "approved"
  | "rejected"
  | "fulfilled"
  | "closed";

export type SupportRequest = {
  id: string;
  reference_code: string;
  user_id: string;
  requester_name: string;
  contact_phone: string;
  contact_email: string;
  location_city: string;
  location_district: string;
  category_id: string;
  title: string;
  description: string;
  amount_requested: string | number | null;
  status: SupportRequestStatus;
  consent: boolean;
  review_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type DonationStatus = "pledged" | "pending" | "verified" | "failed" | "refunded";

export type Donation = {
  id: string;
  reference_code: string;
  initiative_id: string;
  donor_id: string | null;
  donor_name: string;
  donor_email: string;
  donor_type: "individual" | "organization" | "anonymous";
  amount: string | number;
  currency: string;
  status: DonationStatus;
  payment_gateway: string;
  gateway_payment_id: string | null;
  is_demo: boolean;
  verified_at: string | null;
  notes: string | null;
  created_at: string;
};

export type Report = {
  id: string;
  title_en: string;
  title_ta: string;
  summary_en: string;
  summary_ta: string;
  content_en: string;
  content_ta: string;
  report_type: "transparency" | "utilization" | "annual";
  initiative_id: string | null;
  period_start: string | null;
  period_end: string | null;
  total_received: string | number;
  total_utilized: string | number;
  status: "draft" | "published";
  is_demo: boolean;
  published_at: string | null;
  created_at: string;
};

export type NotificationRow = {
  id: string;
  user_id: string;
  title_en: string;
  title_ta: string;
  body_en: string;
  body_ta: string;
  link: string | null;
  type: string;
  read_at: string | null;
  created_at: string;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "new" | "read" | "archived";
  created_at: string;
};

export type AuditLog = {
  id: number;
  actor_id: string | null;
  actor_role: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type DocumentRow = {
  id: string;
  owner_id: string;
  support_request_id: string | null;
  initiative_id: string | null;
  organization_id: string | null;
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size: number;
  kind: string;
  created_at: string;
};

export const PROFILE_COLUMNS =
  "id, full_name, phone, city, locale, role, avatar_url, created_at";
export const ORGANIZATION_COLUMNS =
  "id, owner_id, name, registration_number, description, website, contact_email, contact_phone, city, district, logo_url, status, verified_at, is_demo, created_at";
export const INITIATIVE_COLUMNS = "*";
