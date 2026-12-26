"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getI18n, type TranslationKey } from "@/lib/i18n";
import {
  formEntries,
  formFile,
  formString,
  invalidState,
  type ActionState,
} from "@/lib/forms";
import { canSubmitInitiative } from "@/lib/rbac";
import { uniqueSlug } from "@/lib/slug";
import { safeUploadName, validateUpload } from "@/lib/uploads";
import { initiativeSchema, organizationSchema } from "@/lib/validations";
import type { Initiative } from "@/lib/types";

function translatedErrorKey(message: string | undefined): TranslationKey | null {
  const text = (message ?? "").toLowerCase();
  if (text.includes("too many")) return "common.rateLimited";
  if (text.includes("verified before")) return "org.initiative.needVerified";
  if (text.includes("administrator") && text.includes("required")) return "common.notAuthorized";
  return null;
}

export async function registerOrganizationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { t } = await getI18n();
  const parsed = organizationSchema.safeParse(formEntries(formData));
  if (!parsed.success) return invalidState(parsed.error, t);

  const { supabase, user, organization } = await getSession();
  if (!user) return { ok: false, error: t("auth.error.unexpected") };
  if (organization) {
    redirect("/dashboard/organization");
  }

  const { error } = await supabase.rpc("register_organization", {
    p_name: parsed.data.name,
    p_registration_number: parsed.data.registration_number ?? null,
    p_description: parsed.data.description ?? "",
    p_contact_email: parsed.data.contact_email,
    p_contact_phone: parsed.data.contact_phone,
    p_city: parsed.data.city,
    p_district: parsed.data.district,
    p_website: parsed.data.website ?? null,
  });

  if (error) {
    const key = translatedErrorKey(error.message);
    if (key) return { ok: false, error: t(key) };
    console.log("[v0] register organization failed", error.code, error.message);
    return { ok: false, error: t("common.error") };
  }

  revalidatePath("/dashboard/organization");
  revalidatePath("/dashboard");
  redirect("/dashboard/organization?status=registered");
}

export async function updateOrganizationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { t } = await getI18n();
  const parsed = organizationSchema.safeParse(formEntries(formData));
  if (!parsed.success) return invalidState(parsed.error, t);

  const { supabase, user, organization } = await getSession();
  if (!user || !organization) return { ok: false, error: t("common.notAuthorized") };

  const { error } = await supabase
    .from("organizations")
    .update({
      name: parsed.data.name,
      registration_number: parsed.data.registration_number ?? null,
      description: parsed.data.description ?? "",
      website: parsed.data.website ?? null,
      contact_email: parsed.data.contact_email,
      contact_phone: parsed.data.contact_phone,
      city: parsed.data.city,
      district: parsed.data.district,
    })
    .eq("id", organization.id)
    .eq("owner_id", user.id);

  if (error) {
    console.log("[v0] organization update failed", error.code, error.message);
    return { ok: false, error: t("common.error") };
  }

  revalidatePath("/dashboard/organization");
  return { ok: true, success: t("org.saved") };
}

export async function submitInitiativeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { t } = await getI18n();
  const parsed = initiativeSchema.safeParse(formEntries(formData));
  if (!parsed.success) return invalidState(parsed.error, t);

  const { supabase, user, profile, organization } = await getSession();
  if (!user || !profile) return { ok: false, error: t("auth.error.unexpected") };
  if (!canSubmitInitiative(profile, organization) || !organization) {
    return { ok: false, error: t("org.initiative.needVerified") };
  }

  const payload = {
    slug: uniqueSlug(parsed.data.title_en, randomUUID()),
    title_en: parsed.data.title_en,
    title_ta: parsed.data.title_ta ?? "",
    summary_en: parsed.data.summary_en,
    summary_ta: parsed.data.summary_ta ?? "",
    description_en: parsed.data.description_en,
    description_ta: parsed.data.description_ta ?? "",
    category_id: parsed.data.category_id,
    organization_id: organization.id,
    created_by: user.id,
    location_city: parsed.data.location_city,
    location_district: parsed.data.location_district,
    state: "Tamil Nadu",
    status: "pending" as const,
    goal_amount: parsed.data.goal_amount,
    beneficiaries_target: parsed.data.beneficiaries_target ?? null,
    donations_enabled: false,
    is_demo: false,
  };

  const { error } = await supabase.from("initiatives").insert(payload);
  if (error) {
    const key = translatedErrorKey(error.message);
    if (key) return { ok: false, error: t(key) };
    console.log("[v0] initiative insert failed", error.code, error.message);
    return { ok: false, error: t("common.error") };
  }

  revalidatePath("/dashboard/organization/initiatives");
  redirect("/dashboard/organization/initiatives?status=submitted");
}

export async function updateInitiativeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { t } = await getI18n();
  const id = formString(formData, "id");
  const parsed = initiativeSchema.safeParse(formEntries(formData));
  if (!parsed.success) return invalidState(parsed.error, t);

  const { supabase, user, profile, organization } = await getSession();
  if (!user || !profile || !organization) {
    return { ok: false, error: t("common.notAuthorized") };
  }

  const { data: existing } = await supabase
    .from("initiatives")
    .select("id, created_by, status, organization_id")
    .eq("id", id)
    .maybeSingle();

  const initiative = existing as Pick<Initiative, "id" | "created_by" | "status" | "organization_id"> | null;
  if (
    !initiative ||
    initiative.created_by !== user.id ||
    initiative.organization_id !== organization.id
  ) {
    return { ok: false, error: t("common.notAuthorized") };
  }
  if (initiative.status !== "pending" && initiative.status !== "rejected") {
    return { ok: false, error: t("common.notAuthorized") };
  }

  const updates: Record<string, unknown> = {
    title_en: parsed.data.title_en,
    title_ta: parsed.data.title_ta ?? "",
    summary_en: parsed.data.summary_en,
    summary_ta: parsed.data.summary_ta ?? "",
    description_en: parsed.data.description_en,
    description_ta: parsed.data.description_ta ?? "",
    category_id: parsed.data.category_id,
    location_city: parsed.data.location_city,
    location_district: parsed.data.location_district,
    goal_amount: parsed.data.goal_amount,
    beneficiaries_target: parsed.data.beneficiaries_target ?? null,
  };
  if (initiative.status === "rejected") updates.status = "pending";

  const { error } = await supabase
    .from("initiatives")
    .update(updates)
    .eq("id", id)
    .eq("created_by", user.id);

  if (error) {
    console.log("[v0] initiative update failed", error.code, error.message);
    return { ok: false, error: t("common.error") };
  }

  revalidatePath("/dashboard/organization/initiatives");
  redirect("/dashboard/organization/initiatives?status=updated");
}

export async function resubmitInitiativeAction(formData: FormData): Promise<void> {
  const id = formString(formData, "id");
  const { supabase, user } = await getSession();
  if (!user || !id) redirect("/dashboard/organization/initiatives?error=denied");

  const { error } = await supabase
    .from("initiatives")
    .update({ status: "pending" })
    .eq("id", id)
    .eq("created_by", user.id)
    .eq("status", "rejected");

  revalidatePath("/dashboard/organization/initiatives");
  if (error) {
    console.log("[v0] resubmit failed", error.code, error.message);
    redirect("/dashboard/organization/initiatives?error=failed");
  }
  redirect("/dashboard/organization/initiatives?status=resubmitted");
}

export async function withdrawInitiativeAction(formData: FormData): Promise<void> {
  const id = formString(formData, "id");
  const { supabase, user } = await getSession();
  if (!user || !id) redirect("/dashboard/organization/initiatives?error=denied");

  const { error } = await supabase
    .from("initiatives")
    .delete()
    .eq("id", id)
    .eq("created_by", user.id)
    .in("status", ["pending", "rejected"]);

  revalidatePath("/dashboard/organization/initiatives");
  if (error) {
    console.log("[v0] withdraw failed", error.code, error.message);
    redirect("/dashboard/organization/initiatives?error=failed");
  }
  redirect("/dashboard/organization/initiatives?status=withdrawn");
}

async function uploadDocument(
  formData: FormData,
  target:
    | { type: "initiative"; id: string }
    | { type: "organization"; id: string },
  kind: "supporting_document" | "registration_certificate",
): Promise<ActionState> {
  const { t } = await getI18n();
  const file = formFile(formData, "document");
  if (!file) return { ok: false, error: t("validation.required") };

  const check = validateUpload({ type: file.type, size: file.size });
  if (!check.ok) return { ok: false, error: t(check.errorKey as TranslationKey) };

  const { supabase, user, organization } = await getSession();
  if (!user || !organization) {
    return { ok: false, error: t("common.notAuthorized") };
  }

  if (target.type === "initiative") {
    const { data: initiative } = await supabase
      .from("initiatives")
      .select("id, created_by, organization_id")
      .eq("id", target.id)
      .maybeSingle();
    const row = initiative as Pick<Initiative, "id" | "created_by" | "organization_id"> | null;
    if (!row || row.created_by !== user.id || row.organization_id !== organization.id) {
      return { ok: false, error: t("common.notAuthorized") };
    }
  } else if (target.id !== organization.id) {
    return { ok: false, error: t("common.notAuthorized") };
  }

  const path = `${user.id}/${randomUUID()}/${safeUploadName(file.name)}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(path, bytes, { contentType: check.mime, upsert: false });

  if (uploadError) {
    console.log("[v0] storage upload failed", uploadError.message);
    return { ok: false, error: t("common.error") };
  }

  const { error: docError } = await supabase.from("documents").insert({
    owner_id: user.id,
    support_request_id: null,
    initiative_id: target.type === "initiative" ? target.id : null,
    organization_id: target.type === "organization" ? target.id : null,
    storage_path: path,
    file_name: safeUploadName(file.name),
    mime_type: check.mime,
    file_size: file.size,
    kind,
  });

  if (docError) {
    console.log("[v0] document insert failed", docError.code, docError.message);
    await supabase.storage.from("documents").remove([path]);
    return { ok: false, error: t("common.error") };
  }

  revalidatePath("/dashboard/organization");
  revalidatePath("/dashboard/organization/initiatives");
  return { ok: true, success: t("org.initiative.docUploaded") };
}

export async function uploadOrgDocumentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const organizationId = formString(formData, "organization_id");
  return uploadDocument(formData, { type: "organization", id: organizationId }, "registration_certificate");
}

export async function uploadInitiativeDocumentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const initiativeId = formString(formData, "initiative_id");
  return uploadDocument(formData, { type: "initiative", id: initiativeId }, "supporting_document");
}
