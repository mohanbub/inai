"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getRepository } from "@/lib/data";
import { assertAdmin, requireOrganization, requireUser } from "@/lib/auth/guards";
import { parseForm, safeActionError, type ActionResult } from "@/lib/actions";
import { initiativeSchema, initiativeUpdateSchema } from "@/lib/validation";
import type { InitiativeStatus, VerificationStatus } from "@/types/domain";

export async function createInitiativeAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireOrganization("/organization/initiatives/new");
  const parsed = parseForm(formData, initiativeSchema, [], ["submit"]);
  if (!parsed.ok) return { error: parsed.error };
  try {
    const repo = getRepository();
    const org = await repo.getOrganizationByOwner(actor.id);
    if (!org) return { error: "Create your organization profile first." };
    const created = await repo.createInitiative(actor.id, org.id, parsed.data);
    revalidatePath("/organization/initiatives");
    revalidatePath("/admin/initiatives");
    redirect(`/organization/initiatives/${created.id}`);
  } catch (error) {
    return safeActionError(error);
  }
}

export async function setInitiativeStatusAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireOrganization("/admin/initiatives");
  assertAdmin(actor);
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as InitiativeStatus;
  const notes = String(formData.get("admin_notes") ?? "") || null;
  if (!["draft", "pending_review", "approved", "rejected", "completed"].includes(status)) {
    return { error: "Invalid status" };
  }
  try {
    await getRepository().setInitiativeStatus(actor.id, id, status, notes);
    revalidatePath("/admin/initiatives");
    revalidatePath("/initiatives");
    revalidatePath("/");
    return { success: "Initiative status updated." };
  } catch (error) {
    return safeActionError(error);
  }
}

export async function createUpdateAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireOrganization("/organization/initiatives");
  const initiativeId = String(formData.get("initiative_id") ?? "");
  const parsed = parseForm(formData, initiativeUpdateSchema);
  if (!parsed.ok) return { error: parsed.error };
  try {
    await getRepository().createUpdate(actor.id, initiativeId, parsed.data);
    revalidatePath(`/initiatives/${initiativeId}`);
    revalidatePath("/admin/reports");
    return { success: "Progress report submitted for verification." };
  } catch (error) {
    return safeActionError(error);
  }
}

export async function setUpdateVerificationAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireUser("/admin/reports");
  assertAdmin(actor);
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as VerificationStatus;
  if (!["pending", "verified", "rejected"].includes(status)) return { error: "Invalid status" };
  try {
    await getRepository().setUpdateVerification(actor.id, id, status);
    revalidatePath("/admin/reports");
    revalidatePath("/transparency");
    revalidatePath("/initiatives");
    return { success: "Progress report verification updated." };
  } catch (error) {
    return safeActionError(error);
  }
}
