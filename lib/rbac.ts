import type { Organization, Profile, SupportRequest, UserRole } from "@/lib/types";

/**
 * Pure authorisation rules mirrored by the database's RLS policies and
 * triggers. Server actions call these before touching the database (fail
 * closed), and tests exercise them directly.
 */

export function canAccessAdmin(role: UserRole | null | undefined): boolean {
  return role === "admin";
}

export function canSubmitInitiative(
  profile: Pick<Profile, "id" | "role"> | null | undefined,
  organization: Pick<Organization, "owner_id" | "status"> | null | undefined,
): boolean {
  if (!profile || profile.role !== "organization") return false;
  if (!organization) return false;
  return organization.owner_id === profile.id && organization.status === "verified";
}

export function canManageInitiative(
  profile: Pick<Profile, "id" | "role"> | null | undefined,
  initiative: { created_by: string; status: string },
): boolean {
  if (!profile) return false;
  if (profile.role === "admin") return true;
  return profile.role === "organization" && initiative.created_by === profile.id;
}

export function canViewSupportRequest(
  profile: Pick<Profile, "id" | "role"> | null | undefined,
  request: Pick<SupportRequest, "user_id">,
): boolean {
  if (!profile) return false;
  return profile.role === "admin" || request.user_id === profile.id;
}

export function canVerifyDonation(role: UserRole | null | undefined): boolean {
  return role === "admin";
}

export function canChangeRole(
  actor: Pick<Profile, "id" | "role">,
  targetUserId: string,
): boolean {
  return actor.role === "admin" && actor.id !== targetUserId;
}

export function canViewInitiativePublicly(
  status: string,
  options?: { createdBy?: string; viewerId?: string | null; isAdmin?: boolean },
): boolean {
  if (status === "published" || status === "completed") return true;
  if (!options?.viewerId) return false;
  return options.isAdmin === true || options.createdBy === options.viewerId;
}

export function canGrantRole(role: string): role is UserRole {
  return role === "user" || role === "organization" || role === "admin";
}
