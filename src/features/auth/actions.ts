"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getRepository } from "@/lib/data";
import { getCurrentUser } from "@/lib/auth/guards";
import { parseForm, safeActionError, type ActionResult } from "@/lib/actions";
import { loginSchema, profileSchema, registerSchema } from "@/lib/validation";

export async function registerAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = parseForm(formData, registerSchema);
  if (!parsed.ok) return { error: parsed.error };
  try {
    const result = await getRepository().register(parsed.data);
    revalidatePath("/", "layout");
    if (result.needsConfirmation) {
      return { success: "Account created. Please check your email to confirm before signing in." };
    }
    redirect(result.profile.role === "organization" ? "/organization" : "/dashboard");
  } catch (error) {
    return safeActionError(error);
  }
}

export async function loginAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = parseForm(formData, loginSchema);
  if (!parsed.ok) return { error: parsed.error };
  try {
    const profile = await getRepository().login(parsed.data);
    revalidatePath("/", "layout");
    const next = String(formData.get("next") ?? "");
    const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : null;
    redirect(safeNext ?? (profile.role === "admin" ? "/admin" : profile.role === "organization" ? "/organization" : "/dashboard"));
  } catch (error) {
    return safeActionError(error);
  }
}

export async function logoutAction(): Promise<void> {
  await getRepository().logout();
  revalidatePath("/", "layout");
}

export async function requestResetAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const email = String(formData.get("email") ?? "").toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Enter a valid email address" };
  try {
    await getRepository().requestPasswordReset(email);
    return { success: "If an account exists, a reset link has been sent." };
  } catch (error) {
    return safeActionError(error);
  }
}

export async function updateProfileAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { error: "Authentication required" };
  const parsed = parseForm(formData, profileSchema, ["skills"]);
  if (!parsed.ok) return { error: parsed.error };
  try {
    await getRepository().updateProfile(user.id, parsed.data);
    revalidatePath("/profile");
    revalidatePath("/", "layout");
    return { success: "Profile updated." };
  } catch (error) {
    return safeActionError(error);
  }
}
