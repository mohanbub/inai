import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDictionary } from "@/i18n";
import { getCurrentUser } from "@/lib/auth/guards";
import { Card } from "@/components/ui/card";
import { LoginForm } from "@/features/auth/auth-forms";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "admin" ? "/admin" : user.role === "organization" ? "/organization" : "/dashboard");
  const { t } = await getDictionary();
  const { next } = await searchParams;
  return (
    <Card className="p-8">
      <h1 className="text-2xl font-bold text-navy-900">{t.auth.loginTitle}</h1>
      <p className="mt-1 mb-7 text-sm text-slate-600">{t.auth.loginSubtitle}</p>
      <LoginForm t={t} next={next} />
      <p className="mt-6 text-center text-sm text-slate-600">
        {t.auth.noAccount}{" "}
        <Link href="/register" className="font-semibold text-teal-700 hover:underline">
          {t.nav.register}
        </Link>
      </p>
    </Card>
  );
}
