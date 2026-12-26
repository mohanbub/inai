import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDictionary } from "@/i18n";
import { getCurrentUser } from "@/lib/auth/guards";
import { Card } from "@/components/ui/card";
import { RegisterForm } from "@/features/auth/auth-forms";

export const metadata: Metadata = { title: "Join INAI" };
export const dynamic = "force-dynamic";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  const { t } = await getDictionary();
  const { role } = await searchParams;
  const defaultRole = role === "volunteer" || role === "organization" ? role : "user";
  const demoMode = !process.env.NEXT_PUBLIC_SUPABASE_URL;
  return (
    <Card className="p-8">
      <h1 className="text-2xl font-bold text-navy-900">{t.auth.registerTitle}</h1>
      <p className="mt-1 mb-7 text-sm text-slate-600">{t.auth.registerSubtitle}</p>
      <RegisterForm t={t} defaultRole={defaultRole} demoMode={demoMode} />
      <p className="mt-6 text-center text-sm text-slate-600">
        {t.auth.hasAccount}{" "}
        <Link href="/login" className="font-semibold text-teal-700 hover:underline">
          {t.auth.loginButton}
        </Link>
      </p>
    </Card>
  );
}
