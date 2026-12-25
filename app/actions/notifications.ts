"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { formString } from "@/lib/forms";

export async function markNotificationRead(formData: FormData): Promise<void> {
  const id = formString(formData, "id");
  const { supabase, user } = await getSession();
  if (!user || !id) return;

  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .is("read_at", null);

  revalidatePath("/dashboard/notifications");
  revalidatePath("/dashboard");
}

export async function markAllNotificationsRead(): Promise<void> {
  const { supabase, user } = await getSession();
  if (!user) return;

  await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("read_at", null);

  revalidatePath("/dashboard/notifications");
  revalidatePath("/dashboard");
}
