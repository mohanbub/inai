import Link from "next/link";
import { HeartHandshake, ShieldAlert } from "lucide-react";
import { getDictionary } from "@/i18n";
import { Logo } from "./logo";

export async function SiteFooter() {
  const { t } = await getDictionary();
  return (
    <footer className="border-t border-navy-800 bg-navy-950 text-slate-300">
      <div className="container-page grid gap-10 py-14 md:grid-cols-4">
        <div className="space-y-4 md:col-span-2">
          <Logo light />
          <p className="max-w-md text-sm leading-relaxed text-slate-400">{t.footer.mission}</p>
          <p className="inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1.5 text-xs font-medium text-teal-200">
            <HeartHandshake className="h-3.5 w-3.5" /> {t.brand.pilot}
          </p>
        </div>
        <div>
          <h4 className="mb-4 text-xs font-bold uppercase tracking-widest text-teal-300">{t.footer.platform}</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/about" className="hover:text-white">{t.nav.about}</Link></li>
            <li><Link href="/initiatives" className="hover:text-white">{t.nav.initiatives}</Link></li>
            <li><Link href="/how-it-works" className="hover:text-white">{t.nav.howItWorks}</Link></li>
            <li><Link href="/organizations" className="hover:text-white">{t.nav.organizations}</Link></li>
            <li><Link href="/transparency" className="hover:text-white">{t.nav.transparency}</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 text-xs font-bold uppercase tracking-widest text-teal-300">{t.footer.getInvolved}</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/volunteer" className="hover:text-white">{t.nav.volunteer}</Link></li>
            <li><Link href="/requests/new" className="hover:text-white">{t.home.ctaPrimary}</Link></li>
            <li><Link href="/register" className="hover:text-white">{t.nav.register}</Link></li>
            <li><Link href="/contact" className="hover:text-white">{t.nav.contact}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-3 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} INAI · {t.footer.rights}</p>
          <p className="inline-flex items-center gap-1.5 text-amber-200/90">
            <ShieldAlert className="h-3.5 w-3.5" /> {t.footer.donationsDisabled}
          </p>
        </div>
      </div>
    </footer>
  );
}
