"use server";

import { revalidatePath } from "next/cache";
import { getRepository } from "@/lib/data";
import { assertAdmin, requireUser } from "@/lib/auth/guards";
import { parseForm, safeActionError, type ActionResult } from "@/lib/actions";
import { impactReportSchema, roleChangeSchema } from "@/lib/validation";
import type { UserRole } from "@/types/domain";

export async function changeRoleAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireUser("/admin/users");
  assertAdmin(actor);
  const userId = String(formData.get("user_id") ?? "");
  const parsed = parseForm(formData, roleChangeSchema);
  if (!parsed.ok) return { error: parsed.error };
  try {
    await getRepository().changeUserRole(actor.id, userId, parsed.data.role as UserRole);
    revalidatePath("/admin/users");
    revalidatePath("/", "layout");
    return { success: "User role updated." };
  } catch (error) {
    return safeActionError(error);
  }
}

export async function createReportAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireUser("/admin/reports");
  assertAdmin(actor);
  const rawMetrics = String(formData.get("metrics") ?? "{}");
  let metrics: Record<string, string | number>;
  try {
    const parsedJson = JSON.parse(rawMetrics) as unknown;
    if (!parsedJson || typeof parsedJson !== "object" || Array.isArray(parsedJson)) {
      return { error: "Metrics must be a JSON object" };
    }
    metrics = parsedJson as Record<string, string | number>;
  } catch {
    return { error: "Metrics must be valid JSON" };
  }
  const parsed = parseForm(formData, impactReportSchema, [], ["published"]);
  if (!parsed.ok) return { error: parsed.error };
  try {
    await getRepository().createReport(actor.id, {
      ...parsed.data,
      metrics,
    });
    revalidatePath("/admin/reports");
    revalidatePath("/transparency");
    return { success: "Impact report created." };
  } catch (error) {
    return safeActionError(error);
  }
}

export async function setReportPublishedAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireUser("/admin/reports");
  assertAdmin(actor);
  const id = String(formData.get("id") ?? "");
  const published = formData.get("published") === "true";
  try {
    await getRepository().setReportPublished(actor.id, id, published);
    revalidatePath("/admin/reports");
    revalidatePath("/transparency");
    return { success: published ? "Report published." : "Report unpublished." };
  } catch (error) {
    return safeActionError(error);
  }
}
