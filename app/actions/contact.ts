"use server";

import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n";
import { formEntries, invalidState, type ActionState } from "@/lib/forms";
import { requestFingerprint } from "@/lib/request";
import { contactSchema } from "@/lib/validations";

export async function submitContactMessage(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { t } = await getI18n();
  const parsed = contactSchema.safeParse(formEntries(formData));
  if (!parsed.success) return invalidState(parsed.error, t);

  const { ip } = await requestFingerprint();
  const supabase = await createClient();

  const { error } = await supabase.rpc("submit_contact_message", {
    p_name: parsed.data.name,
    p_email: parsed.data.email,
    p_subject: parsed.data.subject,
    p_message: parsed.data.message,
    p_rate_key: ip,
  });

  if (error) {
    if ((error.message ?? "").toLowerCase().includes("too many")) {
      return { ok: false, error: t("common.rateLimited") };
    }
    console.log("[v0] contact message failed", error.code, error.message);
    return { ok: false, error: t("common.error") };
  }

  return { ok: true, success: t("contact.form.success") };
}
