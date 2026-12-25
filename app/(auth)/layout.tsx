import Link from "next/link";
import { Logo } from "@/components/annai/logo";
import { getI18n } from "@/lib/i18n";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getI18n();

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div
        aria-hidden="true"
        className="ledger-grid pointer-events-none absolute inset-0 -z-10 opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
      />
      <div className="w-full max-w-md space-y-8">
        <div className="space-y-2 text-center">
          <Logo className="justify-center" showTamil />
          <p className="text-sm text-muted-foreground">{t("app.tagline")}</p>
        </div>
        {children}
        <p className="text-center text-xs text-muted-foreground">
          <Link href="/" className="underline-offset-4 hover:underline">
            {t("nav.home")}
          </Link>
        </p>
      </div>
    </div>
  );
}
