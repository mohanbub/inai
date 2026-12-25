import type { Metadata } from "next";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n";

export const metadata: Metadata = { title: "Check your email" };

export default async function SignUpSuccessPage() {
  const { t } = await getI18n();

  return (
    <div className="rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-8">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-secondary/15 text-secondary">
        <MailCheck className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-bold text-primary">
        {t("auth.signup.success.title")}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {t("auth.signup.success.body")}
      </p>
      <Button asChild className="mt-6 h-10 w-full justify-center">
        <Link href="/auth/login">{t("auth.signup.success.cta")}</Link>
      </Button>
    </div>
  );
}
