"use server";

import { revalidatePath } from "next/cache";
import { getRepository } from "@/lib/data";
import { parseForm, safeActionError, type ActionResult } from "@/lib/actions";
import { contactSchema } from "@/lib/validation";

export async function contactAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = parseForm(formData, contactSchema);
  if (!parsed.ok) return { error: parsed.error };
  try {
    await getRepository().createContactMessage(parsed.data);
    revalidatePath("/admin");
    return { success: "Thank you for reaching out. Our team will respond soon." };
  } catch (error) {
    return safeActionError(error);
  }
}
