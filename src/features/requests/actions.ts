"use server";

import { revalidatePath } from "next/cache";
import { getRepository } from "@/lib/data";
import { assertAdmin, requireUser } from "@/lib/auth/guards";
import { parseForm, safeActionError, type ActionResult } from "@/lib/actions";
import { requestStatusSchema, supportRequestSchema } from "@/lib/validation";

export async function createRequestAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireUser("/requests/new");
  const parsed = parseForm(formData, supportRequestSchema);
  if (!parsed.ok) return { error: parsed.error };
  try {
    await getRepository().createRequest(user.id, parsed.data);
    revalidatePath("/dashboard");
    revalidatePath("/requests");
    revalidatePath("/");
    return { success: "Your request has been submitted. Our team will review it shortly." };
  } catch (error) {
    return safeActionError(error);
  }
}

export async function updateRequestStatusAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireUser("/admin/requests");
  assertAdmin(actor);
  const id = String(formData.get("id") ?? "");
  const parsed = parseForm(formData, requestStatusSchema);
  if (!parsed.ok) return { error: parsed.error };
  try {
    await getRepository().updateRequestStatus(actor.id, id, parsed.data);
    revalidatePath("/admin/requests");
    revalidatePath("/dashboard");
    revalidatePath("/");
    return { success: "Request updated." };
  } catch (error) {
    return safeActionError(error);
  }
}
