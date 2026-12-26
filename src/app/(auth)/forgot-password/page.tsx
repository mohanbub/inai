import type { Metadata } from "next";
import Link from "next/link";
import { getDictionary } from "@/i18n";
import { Card } from "@/components/ui/card";
import { ResetForm } from "@/features/auth/auth-forms";

export const metadata: Metadata = { title: "Reset password" };

export default async function ForgotPasswordPage() {
  const { t } = await getDictionary();
  return (
    <Card className="p-8">
      <h1 className="text-2xl font-bold text-navy-900">{t.auth.resetTitle}</h1>
      <p className="mt-1 mb-7 text-sm text-slate-600">{t.auth.resetBody}</p>
      <ResetForm t={t} />
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-semibold text-teal-700 hover:underline">
          {t.auth.loginButton}
        </Link>
      </p>
    </Card>
  );
}
