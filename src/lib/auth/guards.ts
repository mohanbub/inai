import { redirect } from "next/navigation";
import { getRepository } from "@/lib/data";
import type { Profile } from "@/types/domain";

export async function getCurrentUser(): Promise<Profile | null> {
  return getRepository().getCurrentUser();
}

export async function requireUser(next = "/dashboard"): Promise<Profile> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireAdmin(next = "/admin"): Promise<Profile> {
  const user = await requireUser(next);
  if (user.role !== "admin") redirect("/dashboard?error=forbidden");
  return user;
}

export async function requireOrganization(next = "/organization"): Promise<Profile> {
  const user = await requireUser(next);
  if (user.role !== "organization" && user.role !== "admin") {
    redirect("/dashboard?error=forbidden");
  }
  return user;
}

export function assertAdmin(user: Profile | null): asserts user is Profile {
  if (!user || user.role !== "admin") throw new Error("Administrator access required");
}

export function assertAuthenticated(user: Profile | null): asserts user is Profile {
  if (!user) throw new Error("Authentication required");
}

export function isDonationsEnabled(): boolean {
  return process.env.NEXT_PUBLIC_DONATIONS_ENABLED === "true";
}
