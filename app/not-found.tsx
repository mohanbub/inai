import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/annai/logo";
import { getI18n } from "@/lib/i18n";

export default async function NotFound() {
  const { t } = await getI18n();

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-16 text-center">
      <div
        aria-hidden="true"
        className="ledger-grid pointer-events-none absolute inset-0 -z-10 opacity-50 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
      />
      <Logo showTamil />
      <p className="mt-8 font-mono text-xs tracking-[0.2em] text-secondary uppercase">404</p>
      <h1 className="mt-3 text-3xl font-bold text-primary sm:text-4xl">
        {t("notFound.title")}
      </h1>
      <p className="mt-3 max-w-md text-base leading-relaxed text-muted-foreground">
        {t("notFound.body")}
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button asChild className="h-10 px-5">
          <Link href="/">{t("nav.home")}</Link>
        </Button>
        <Button asChild variant="outline" className="h-10 px-5">
          <Link href="/initiatives">{t("nav.initiatives")}</Link>
        </Button>
      </div>
    </div>
  );
}
