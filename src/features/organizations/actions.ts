"use server";

import { revalidatePath } from "next/cache";
import { getRepository } from "@/lib/data";
import { assertAdmin, requireOrganization } from "@/lib/auth/guards";
import { parseForm, safeActionError, type ActionResult } from "@/lib/actions";
import { organizationSchema, verificationSchema } from "@/lib/validation";
import type { VerificationStatus } from "@/types/domain";

export async function createOrganizationAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireOrganization("/organization");
  const parsed = parseForm(formData, organizationSchema, ["focus_areas"]);
  if (!parsed.ok) return { error: parsed.error };
  try {
    await getRepository().createOrganization(actor.id, parsed.data);
    revalidatePath("/organization");
    revalidatePath("/organizations");
    return { success: "Organization profile submitted for verification." };
  } catch (error) {
    return safeActionError(error);
  }
}

export async function updateOrganizationAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireOrganization("/organization");
  const id = String(formData.get("id") ?? "");
  const parsed = parseForm(formData, organizationSchema, ["focus_areas"]);
  if (!parsed.ok) return { error: parsed.error };
  try {
    await getRepository().updateOrganization(actor.id, id, parsed.data);
    revalidatePath("/organization");
    revalidatePath("/organizations");
    return { success: "Organization updated." };
  } catch (error) {
    return safeActionError(error);
  }
}

export async function setOrganizationVerificationAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireOrganization("/admin/organizations");
  assertAdmin(actor);
  const id = String(formData.get("id") ?? "");
  const parsed = parseForm(formData, verificationSchema);
  if (!parsed.ok) return { error: parsed.error };
  try {
    await getRepository().setOrganizationVerification(
      actor.id,
      id,
      parsed.data.status as VerificationStatus,
      parsed.data.notes,
    );
    revalidatePath("/admin/organizations");
    revalidatePath("/organizations");
    revalidatePath("/");
    return { success: "Verification status updated." };
  } catch (error) {
    return safeActionError(error);
  }
}
