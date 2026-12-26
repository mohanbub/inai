import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  ORGANIZATION_COLUMNS,
  PROFILE_COLUMNS,
  type Organization,
  type Profile,
} from "@/lib/types";

/**
 * Resolves the current visitor once per request: auth user, profile row and
 * (for organisation accounts) their organisation profile. Role is always read
 * from the server-controlled profiles table, never from user metadata.
 */
export const getSession = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, profile: null, organization: null };
  }

  const { data: profileData } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", user.id)
    .maybeSingle();
  const profile = (profileData as Profile | null) ?? null;

  let organization: Organization | null = null;
  if (profile?.role === "organization") {
    const { data: orgData } = await supabase
      .from("organizations")
      .select(ORGANIZATION_COLUMNS)
      .eq("owner_id", user.id)
      .maybeSingle();
    organization = (orgData as Organization | null) ?? null;
  }

  return { supabase, user, profile, organization };
});

export type AuthedSession = Awaited<ReturnType<typeof getSession>> & {
  user: NonNullable<Awaited<ReturnType<typeof getSession>>["user"]>;
  profile: Profile;
};

export async function requireUser(nextPath?: string): Promise<AuthedSession> {
  const session = await getSession();
  if (!session.user) {
    redirect(
      nextPath ? `/auth/login?next=${encodeURIComponent(nextPath)}` : "/auth/login",
    );
  }
  if (!session.profile) {
    // Auth user without a profile row (should not happen thanks to the
    // signup trigger). Send them to sign in rather than crashing.
    redirect("/auth/login?error=profile_missing");
  }
  return session as AuthedSession;
}

export async function requireAdmin(): Promise<AuthedSession> {
  const session = await requireUser("/dashboard");
  if (session.profile.role !== "admin") {
    redirect("/dashboard");
  }
  return session;
}
