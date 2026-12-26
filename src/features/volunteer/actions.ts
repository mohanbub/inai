"use server";

import { revalidatePath } from "next/cache";
import { getRepository } from "@/lib/data";
import { assertAdmin, requireUser } from "@/lib/auth/guards";
import { parseForm, safeActionError, type ActionResult } from "@/lib/actions";
import { volunteerApplicationSchema } from "@/lib/validation";
import type { VolunteerStatus } from "@/types/domain";

export async function submitVolunteerAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireUser("/volunteer/apply");
  const parsed = parseForm(formData, volunteerApplicationSchema, ["areas_of_interest"]);
  if (!parsed.ok) return { error: parsed.error };
  try {
    await getRepository().submitVolunteerApplication(actor.id, parsed.data);
    revalidatePath("/dashboard");
    revalidatePath("/admin/volunteers");
    return { success: "Thank you! Your application is pending review." };
  } catch (error) {
    return safeActionError(error);
  }
}

export async function setVolunteerStatusAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireUser("/admin/volunteers");
  assertAdmin(actor);
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as VolunteerStatus;
  if (!["pending", "approved", "declined"].includes(status)) return { error: "Invalid status" };
  try {
    await getRepository().setVolunteerStatus(actor.id, id, status);
    revalidatePath("/admin/volunteers");
    revalidatePath("/dashboard");
    return { success: "Volunteer application updated." };
  } catch (error) {
    return safeActionError(error);
  }
}
