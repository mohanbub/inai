import type { Metadata } from "next";
import Link from "next/link";
import { SignupForm } from "@/components/forms/signup-form";
import { getI18n } from "@/lib/i18n";

export const metadata: Metadata = { title: "Create account" };

export default async function SignUpPage() {
  const { t } = await getI18n();

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="mb-6 space-y-1.5">
        <h1 className="text-2xl font-bold text-primary">{t("auth.signup.title")}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">{t("auth.signup.lede")}</p>
      </div>

      <SignupForm />

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {t("auth.signup.haveAccount")}{" "}
        <Link
          href="/auth/login"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          {t("auth.signup.signIn")}
        </Link>
      </p>
    </div>
  );
}
