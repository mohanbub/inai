import type { Metadata } from "next";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n";

export const metadata: Metadata = { title: "Sign-in problem" };

export default async function AuthErrorPage() {
  const { t } = await getI18n();

  return (
    <div className="rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-8">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <TriangleAlert className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-bold text-primary">{t("auth.error.title")}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("auth.error.body")}</p>
      <Button asChild className="mt-6 h-10 w-full justify-center">
        <Link href="/auth/login">{t("auth.login.submit")}</Link>
      </Button>
    </div>
  );
}
