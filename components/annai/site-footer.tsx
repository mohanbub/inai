import Link from "next/link";
import { getI18n } from "@/lib/i18n";
import { Logo } from "@/components/annai/logo";

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div className="space-y-3">
      <h2 className="font-mono text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
        {title}
      </h2>
      <ul className="space-y-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="text-sm text-foreground/80 transition-colors hover:text-primary"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function SiteFooter() {
  const { t } = await getI18n();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-border bg-card">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr]">
        <div className="space-y-3">
          <Logo showTamil />
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            {t("footer.tagline")}
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">{t("footer.pilot")}</p>
        </div>

        <FooterColumn
          title={t("footer.explore")}
          links={[
            { href: "/initiatives", label: t("nav.initiatives") },
            { href: "/transparency", label: t("nav.transparency") },
            { href: "/about", label: t("nav.about") },
            { href: "/donate", label: t("nav.donate") },
          ]}
        />
        <FooterColumn
          title={t("footer.participate")}
          links={[
            { href: "/request-support", label: t("nav.requestSupport") },
            { href: "/contact", label: t("nav.contact") },
            { href: "/auth/sign-up", label: t("nav.signUp") },
            { href: "/auth/login", label: t("nav.signIn") },
          ]}
        />
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-5 text-xs leading-relaxed text-muted-foreground sm:px-6 md:flex-row md:items-start md:justify-between">
          <p className="max-w-3xl">
            {t("footer.legal")} {t("footer.disclaimer")}
          </p>
          <p className="shrink-0">{t("footer.rights", { year })}</p>
        </div>
      </div>
    </footer>
  );
}
