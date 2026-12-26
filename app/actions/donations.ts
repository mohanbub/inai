"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { getI18n } from "@/lib/i18n";
import { formEntries, invalidState, type ActionState } from "@/lib/forms";
import { pledgeSchema } from "@/lib/validations";

/**
 * Records a non-transactional pledge of interest. No money moves and no
 * payment record is created as verified — that only happens through
 * record_verified_donation (server-side webhook or an admin with proof).
 */
export async function createPledgeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { t } = await getI18n();
  const parsed = pledgeSchema.safeParse(formEntries(formData));
  if (!parsed.success) return invalidState(parsed.error, t);

  const { supabase, user } = await getSession();
  if (!user) {
    return { ok: false, error: t("donate.pledge.signIn") };
  }

  const { data: donationId, error } = await supabase.rpc("create_donation_pledge", {
    p_initiative_id: parsed.data.initiative_id,
    p_amount: parsed.data.amount,
    p_donor_name: parsed.data.donor_name,
    p_donor_email: parsed.data.donor_email,
    p_donor_type: parsed.data.donor_type,
    p_anonymous: parsed.data.anonymous === "on",
  });

  if (error || !donationId) {
    const message = (error?.message ?? "").toLowerCase();
    if (message.includes("too many")) {
      return { ok: false, error: t("common.rateLimited") };
    }
    if (message.includes("not open") || message.includes("not eligible")) {
      return { ok: false, error: t("initiative.donationsClosed") };
    }
    if (message.includes("authentication required")) {
      return { ok: false, error: t("donate.pledge.signIn") };
    }
    console.log("[v0] pledge failed", error?.code, error?.message);
    return { ok: false, error: t("common.error") };
  }

  const { data: row } = await supabase
    .from("donations")
    .select("reference_code")
    .eq("id", donationId as string)
    .maybeSingle();

  const reference = (row as { reference_code: string } | null)?.reference_code ?? "—";

  revalidatePath("/donate");
  revalidatePath("/dashboard/donations");

  return {
    ok: true,
    success: t("donate.pledge.success", { ref: reference }),
    data: { reference },
  };
}
