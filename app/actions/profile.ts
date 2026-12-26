"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { getI18n } from "@/lib/i18n";
import { formEntries, invalidState, type ActionState } from "@/lib/forms";
import { profileSchema } from "@/lib/validations";

export async function updateProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { t } = await getI18n();
  const parsed = profileSchema.safeParse(formEntries(formData));
  if (!parsed.success) return invalidState(parsed.error, t);

  const { supabase, user } = await getSession();
  if (!user) return { ok: false, error: t("auth.error.unexpected") };

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone ?? null,
      city: parsed.data.city ?? null,
    })
    .eq("id", user.id);

  if (error) {
    console.log("[v0] profile update failed", error.code, error.message);
    return { ok: false, error: t("common.error") };
  }

  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard");
  return { ok: true, success: t("profile.saved") };
}
