"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { formString } from "@/lib/forms";

export async function removeSavedInitiative(formData: FormData): Promise<void> {
  const initiativeId = formString(formData, "initiative_id");
  const { supabase, user } = await getSession();
  if (!user || !initiativeId) return;

  await supabase
    .from("saved_initiatives")
    .delete()
    .eq("user_id", user.id)
    .eq("initiative_id", initiativeId);

  revalidatePath("/dashboard/saved");
  revalidatePath("/dashboard");
}
