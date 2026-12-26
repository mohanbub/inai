"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getI18n, type TranslationKey } from "@/lib/i18n";
import { formEntries, formFile, invalidState, type ActionState } from "@/lib/forms";
import { safeUploadName, validateUpload } from "@/lib/uploads";
import { supportRequestSchema } from "@/lib/validations";

export async function submitSupportRequest(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { t } = await getI18n();
  const parsed = supportRequestSchema.safeParse(formEntries(formData));
  if (!parsed.success) return invalidState(parsed.error, t);

  const { supabase, user } = await getSession();
  if (!user) {
    return { ok: false, error: t("auth.login.lede") };
  }

  const file = formFile(formData, "document");
  if (file) {
    const check = validateUpload({ type: file.type, size: file.size });
    if (!check.ok) {
      return {
        ok: false,
        error: t("common.invalid"),
        fieldErrors: { document: t(check.errorKey as TranslationKey) },
      };
    }
  }

  const { data: allowed, error: limitError } = await supabase.rpc("check_rate_limit", {
    p_bucket: "support_request",
    p_key: user.id,
    p_limit: 5,
    p_window_seconds: 3600,
  });
  if (!limitError && allowed === false) {
    return { ok: false, error: t("common.rateLimited") };
  }

  const { data: inserted, error } = await supabase
    .from("support_requests")
    .insert({
      user_id: user.id,
      requester_name: parsed.data.requester_name,
      contact_phone: parsed.data.contact_phone,
      contact_email: parsed.data.contact_email,
      location_city: parsed.data.location_city,
      location_district: parsed.data.location_district,
      category_id: parsed.data.category_id,
      title: parsed.data.title,
      description: parsed.data.description,
      amount_requested: parsed.data.amount_requested ?? null,
      consent: true,
    })
    .select("id, reference_code")
    .single();

  if (error || !inserted) {
    console.log("[v0] support request insert failed", error?.code, error?.message);
    return { ok: false, error: t("common.error") };
  }

  const request = inserted as { id: string; reference_code: string };

  if (file) {
    const check = validateUpload({ type: file.type, size: file.size });
    if (check.ok) {
      const path = `${user.id}/${randomUUID()}/${safeUploadName(file.name)}`;
      const bytes = Buffer.from(await file.arrayBuffer());
      const { error: uploadError } = await supabase.storage
        .from("documents")
        .upload(path, bytes, { contentType: check.mime, upsert: false });

      if (uploadError) {
        console.log("[v0] document upload failed", uploadError.message);
      } else {
        const { error: docError } = await supabase.from("documents").insert({
          owner_id: user.id,
          support_request_id: request.id,
          storage_path: path,
          file_name: safeUploadName(file.name),
          mime_type: check.mime,
          file_size: file.size,
          kind: "supporting_document",
        });
        if (docError) {
          console.log("[v0] document row insert failed", docError.code, docError.message);
          await supabase.storage.from("documents").remove([path]);
        }
      }
    }
  }

  revalidatePath("/dashboard/requests");
  revalidatePath("/dashboard");

  redirect(`/dashboard/requests?submitted=${encodeURIComponent(request.reference_code)}`);
}
