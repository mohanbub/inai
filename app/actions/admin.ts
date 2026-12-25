"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getI18n } from "@/lib/i18n";
import { formEntries, formString, invalidState, type ActionState } from "@/lib/forms";
import {
  messageStatusSchema,
  organizationDecisionSchema,
  reportSchema,
  requestStatusSchema,
  reviewInitiativeSchema,
  roleSchema,
  verifyDonationSchema,
} from "@/lib/validations";

async function requireAdminSession() {
  const session = await getSession();
  const isAdmin = session.profile?.role === "admin";
  const userId = session.user?.id ?? null;
  return { ...session, isAdmin, userId };
}

export async function reviewInitiativeForm(formData: FormData): Promise<void> {
  const { supabase, isAdmin, userId } = await requireAdminSession();
  if (!isAdmin || !userId) redirect("/dashboard/admin/initiatives?error=denied");

  const parsed = reviewInitiativeSchema.safeParse(formEntries(formData));
  if (!parsed.success) redirect("/dashboard/admin/initiatives?error=invalid");

  const { id, decision, notes } = parsed.data;
  const update: Record<string, unknown> = {};

  if (decision === "approve") {
    update.status = "published";
    update.review_notes = notes ?? null;
    update.reviewed_by = userId;
    update.reviewed_at = new Date().toISOString();
  } else if (decision === "reject") {
    update.status = "rejected";
    update.review_notes = notes ?? null;
    update.reviewed_by = userId;
    update.reviewed_at = new Date().toISOString();
  } else if (decision === "archive") {
    update.status = "archived";
  } else if (decision === "complete") {
    update.status = "completed";
  } else if (decision === "enable_donations") {
    update.donations_enabled = true;
  } else {
    update.donations_enabled = false;
  }

  const { error } = await supabase.from("initiatives").update(update).eq("id", id);
  revalidatePath("/dashboard/admin/initiatives");
  revalidatePath("/initiatives");
  revalidatePath("/transparency");

  if (error) {
    console.log("[v0] review initiative failed", error.code, error.message);
    redirect("/dashboard/admin/initiatives?error=failed");
  }
  redirect(`/dashboard/admin/initiatives?status=${decision}`);
}

export async function decideOrganizationForm(formData: FormData): Promise<void> {
  const { supabase, isAdmin, userId } = await requireAdminSession();
  if (!isAdmin || !userId) redirect("/dashboard/admin/organizations?error=denied");

  const parsed = organizationDecisionSchema.safeParse(formEntries(formData));
  if (!parsed.success) redirect("/dashboard/admin/organizations?error=invalid");

  const update =
    parsed.data.decision === "verify"
      ? {
          status: "verified",
          verified_at: new Date().toISOString(),
          verified_by: userId,
        }
      : { status: "suspended" };

  const { error } = await supabase
    .from("organizations")
    .update(update)
    .eq("id", parsed.data.id);

  revalidatePath("/dashboard/admin/organizations");
  if (error) {
    console.log("[v0] organisation decision failed", error.code, error.message);
    redirect("/dashboard/admin/organizations?error=failed");
  }
  redirect(`/dashboard/admin/organizations?status=${parsed.data.decision === "verify" ? "verified" : "suspended"}`);
}

export async function updateRequestStatusForm(formData: FormData): Promise<void> {
  const { supabase, isAdmin } = await requireAdminSession();
  if (!isAdmin) redirect("/dashboard/admin/requests?error=denied");

  const parsed = requestStatusSchema.safeParse(formEntries(formData));
  if (!parsed.success) redirect("/dashboard/admin/requests?error=invalid");

  const { error } = await supabase
    .from("support_requests")
    .update({ status: parsed.data.status, review_notes: parsed.data.notes ?? null })
    .eq("id", parsed.data.id);

  revalidatePath("/dashboard/admin/requests");
  if (error) {
    console.log("[v0] request status update failed", error.code, error.message);
    redirect("/dashboard/admin/requests?error=failed");
  }
  redirect("/dashboard/admin/requests?status=updated");
}

export async function verifyDonationForm(formData: FormData): Promise<void> {
  const { supabase, isAdmin } = await requireAdminSession();
  if (!isAdmin) redirect("/dashboard/admin/donations?error=denied");

  const parsed = verifyDonationSchema.safeParse(formEntries(formData));
  if (!parsed.success) redirect("/dashboard/admin/donations?error=invalid");

  const { error } = await supabase.rpc("admin_verify_donation", {
    p_donation_id: parsed.data.id,
    p_reference: parsed.data.reference,
    p_note: parsed.data.note ?? null,
    p_gateway: "offline",
  });

  revalidatePath("/dashboard/admin/donations");
  revalidatePath("/donate");
  revalidatePath("/transparency");

  if (error) {
    console.log("[v0] donation verification failed", error.code, error.message);
    redirect("/dashboard/admin/donations?error=failed");
  }
  redirect("/dashboard/admin/donations?status=verified");
}

export async function markDonationFailedForm(formData: FormData): Promise<void> {
  const { supabase, isAdmin } = await requireAdminSession();
  if (!isAdmin) redirect("/dashboard/admin/donations?error=denied");

  const id = formString(formData, "id");
  if (!id) redirect("/dashboard/admin/donations?error=invalid");

  const { error } = await supabase
    .from("donations")
    .update({ status: "failed" })
    .eq("id", id)
    .in("status", ["pledged", "pending"]);

  revalidatePath("/dashboard/admin/donations");
  if (error) {
    console.log("[v0] donation failed-mark error", error.code, error.message);
    redirect("/dashboard/admin/donations?error=failed");
  }
  redirect("/dashboard/admin/donations?status=failed");
}

export async function setUserRoleForm(formData: FormData): Promise<void> {
  const { supabase, isAdmin } = await requireAdminSession();
  if (!isAdmin) redirect("/dashboard/admin/users?error=denied");

  const parsed = roleSchema.safeParse(formEntries(formData));
  if (!parsed.success) redirect("/dashboard/admin/users?error=invalid");

  const { error } = await supabase.rpc("admin_set_user_role", {
    p_user_id: parsed.data.user_id,
    p_role: parsed.data.role,
  });

  revalidatePath("/dashboard/admin/users");
  if (error) {
    console.log("[v0] role change failed", error.code, error.message);
    redirect("/dashboard/admin/users?error=failed");
  }
  redirect("/dashboard/admin/users?status=updated");
}

export async function createReportAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { t } = await getI18n();
  const parsed = reportSchema.safeParse(formEntries(formData));
  if (!parsed.success) return invalidState(parsed.error, t);

  const { supabase, isAdmin, userId } = await requireAdminSession();
  if (!isAdmin || !userId) return { ok: false, error: t("common.notAuthorized") };

  const publish = parsed.data.publish === "on";
  const { error } = await supabase.from("reports").insert({
    title_en: parsed.data.title_en,
    title_ta: parsed.data.title_ta ?? "",
    summary_en: parsed.data.summary_en,
    summary_ta: parsed.data.summary_ta ?? "",
    content_en: parsed.data.content_en ?? "",
    content_ta: parsed.data.content_ta ?? "",
    report_type: parsed.data.report_type,
    initiative_id: parsed.data.initiative_id ?? null,
    period_start: parsed.data.period_start ?? null,
    period_end: parsed.data.period_end ?? null,
    total_received: parsed.data.total_received,
    total_utilized: parsed.data.total_utilized,
    status: publish ? "published" : "draft",
    published_at: publish ? new Date().toISOString() : null,
    is_demo: false,
    created_by: userId,
  });

  if (error) {
    console.log("[v0] report insert failed", error.code, error.message);
    return { ok: false, error: t("common.error") };
  }

  revalidatePath("/dashboard/admin/reports");
  revalidatePath("/transparency");
  return { ok: true, success: t("admin.reports.created") };
}

export async function reportStatusForm(formData: FormData): Promise<void> {
  const { supabase, isAdmin } = await requireAdminSession();
  if (!isAdmin) redirect("/dashboard/admin/reports?error=denied");

  const id = formString(formData, "id");
  const action = formString(formData, "action");
  if (!id) redirect("/dashboard/admin/reports?error=invalid");

  let error = null;
  if (action === "publish") {
    ({ error } = await supabase
      .from("reports")
      .update({ status: "published", published_at: new Date().toISOString() })
      .eq("id", id));
  } else if (action === "unpublish") {
    ({ error } = await supabase.from("reports").update({ status: "draft" }).eq("id", id));
  } else if (action === "delete") {
    ({ error } = await supabase.from("reports").delete().eq("id", id));
  } else {
    redirect("/dashboard/admin/reports?error=invalid");
  }

  revalidatePath("/dashboard/admin/reports");
  revalidatePath("/transparency");

  if (error) {
    console.log("[v0] report status change failed", error.code, error.message);
    redirect("/dashboard/admin/reports?error=failed");
  }
  redirect(`/dashboard/admin/reports?status=${action === "delete" ? "deleted" : action === "publish" ? "published" : "unpublished"}`);
}

export async function updateMessageStatusForm(formData: FormData): Promise<void> {
  const { supabase, isAdmin } = await requireAdminSession();
  if (!isAdmin) redirect("/dashboard/admin/messages?error=denied");

  const parsed = messageStatusSchema.safeParse(formEntries(formData));
  if (!parsed.success) redirect("/dashboard/admin/messages?error=invalid");

  const { error } = await supabase
    .from("contact_messages")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id);

  revalidatePath("/dashboard/admin/messages");
  if (error) {
    console.log("[v0] message status update failed", error.code, error.message);
    redirect("/dashboard/admin/messages?error=failed");
  }
  redirect("/dashboard/admin/messages?status=updated");
}
