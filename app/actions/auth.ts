"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n";
import { formEntries, invalidState, type ActionState } from "@/lib/forms";
import { loginSchema, signupSchema } from "@/lib/validations";

function safeNext(value: unknown): string {
  if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return "/dashboard";
}

async function requestFingerprint(): Promise<{ ip: string; origin: string }> {
  const store = await headers();
  const forwarded = store.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || store.get("x-real-ip") || "unknown";
  const host = store.get("x-forwarded-host") ?? store.get("host") ?? "localhost:3000";
  const proto = store.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return { ip, origin: `${proto}://${host}` };
}

export async function signInAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { t } = await getI18n();
  const parsed = loginSchema.safeParse(formEntries(formData));
  if (!parsed.success) return invalidState(parsed.error, t);

  const supabase = await createClient();
  const { ip } = await requestFingerprint();

  const { data: allowed, error: limitError } = await supabase.rpc("check_rate_limit", {
    p_bucket: "login",
    p_key: `${ip}:${parsed.data.email}`,
    p_limit: 10,
    p_window_seconds: 300,
  });
  if (!limitError && allowed === false) {
    return { ok: false, error: t("auth.error.rateLimited") };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    const code = error.code ?? "";
    if (code === "email_not_confirmed") {
      return { ok: false, error: t("auth.error.emailNotConfirmed") };
    }
    if (error.status === 429 || code === "over_request_rate_limit") {
      return { ok: false, error: t("auth.error.rateLimited") };
    }
    if (code === "invalid_credentials" || error.status === 400) {
      return { ok: false, error: t("auth.error.invalidCredentials") };
    }
    console.log("[v0] sign-in failed", error.status, code);
    return { ok: false, error: t("auth.error.unexpected") };
  }

  redirect(safeNext(formData.get("next")));
}

export async function signUpAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { t, locale } = await getI18n();
  const parsed = signupSchema.safeParse(formEntries(formData));
  if (!parsed.success) return invalidState(parsed.error, t);

  const supabase = await createClient();
  const { ip, origin } = await requestFingerprint();

  const { data: allowed, error: limitError } = await supabase.rpc("check_rate_limit", {
    p_bucket: "signup",
    p_key: ip,
    p_limit: 6,
    p_window_seconds: 3600,
  });
  if (!limitError && allowed === false) {
    return { ok: false, error: t("auth.error.rateLimited") };
  }

  const redirectTo =
    process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${origin}/auth/callback`;

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: redirectTo,
      data: { full_name: parsed.data.full_name, locale },
    },
  });

  if (error) {
    const code = error.code ?? "";
    if (code === "weak_password") {
      return { ok: false, error: t("auth.error.passwordWeak") };
    }
    if (code === "user_already_exists" || code === "email_exists") {
      return { ok: false, error: t("auth.error.emailTaken") };
    }
    if (error.status === 429 || code === "over_request_rate_limit") {
      return { ok: false, error: t("auth.error.rateLimited") };
    }
    console.log("[v0] sign-up failed", error.status, code);
    return { ok: false, error: t("auth.error.unexpected") };
  }

  if (data.session) {
    redirect("/dashboard");
  }
  redirect("/auth/sign-up-success");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
