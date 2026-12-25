import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { LocaleSwitcher } from "@/components/annai/locale-switcher";
import { Logo } from "@/components/annai/logo";
import { MobileNav } from "@/components/annai/mobile-nav";
import { NavLinks } from "@/components/annai/nav-links";

export async function SiteHeader() {
  const { t } = await getI18n();
  const { user } = await getSession();

  const links = [
    { href: "/", label: t("nav.home") },
    { href: "/about", label: t("nav.about") },
    { href: "/initiatives", label: t("nav.initiatives") },
    { href: "/transparency", label: t("nav.transparency") },
    { href: "/contact", label: t("nav.contact") },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Logo showTamil />

        <NavLinks links={links} className="hidden items-center gap-1 self-stretch lg:flex" />

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <LocaleSwitcher />
          {user ? (
            <Button asChild variant="ghost" className="h-9 px-3">
              <Link href="/dashboard">{t("nav.dashboard")}</Link>
            </Button>
          ) : (
            <Button asChild variant="ghost" className="h-9 px-3">
              <Link href="/auth/login">{t("nav.signIn")}</Link>
            </Button>
          )}
          <Button asChild variant="secondary" className="h-9 px-3.5">
            <Link href="/request-support">{t("nav.requestSupport")}</Link>
          </Button>
          <Button
            asChild
            className="h-9 bg-accent px-3.5 text-accent-foreground hover:bg-accent/85"
          >
            <Link href="/donate">{t("nav.donate")}</Link>
          </Button>
        </div>

        <div className="ml-auto flex items-center gap-1.5 lg:hidden">
          <LocaleSwitcher className="hidden sm:inline-flex" />
          <MobileNav links={links} isAuthed={Boolean(user)} />
        </div>
      </div>
    </header>
  );
}
