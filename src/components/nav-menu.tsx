"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, LayoutDashboard, ShieldCheck, LogOut } from "lucide-react";
import { publicNav, getByPath } from "@/lib/navigation";
import { useI18n } from "@/i18n/provider";
import { LanguageSwitcher } from "./language-switcher";
import { logoutAction } from "@/features/auth/actions";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/domain";

export function NavMenu({ role }: { role: UserRole | null }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useI18n();

  const links = publicNav.map((item) => ({ ...item, label: getByPath(t, `nav.${item.key}`) }));
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex items-center gap-3">
      <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
        {links.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive(item.href)
                ? "bg-teal-50 text-teal-800"
                : "text-slate-700 hover:bg-slate-100 hover:text-navy-900",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <LanguageSwitcher className="hidden sm:inline-flex" />

      {role ? (
        <div className="hidden items-center gap-2 lg:flex">
          <Link
            href={role === "admin" ? "/admin" : role === "organization" ? "/organization" : "/dashboard"}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
          >
            {role === "admin" ? <ShieldCheck className="h-4 w-4" /> : <LayoutDashboard className="h-4 w-4" />}
            {role === "admin" ? t.nav.admin : t.nav.dashboard}
          </Link>
          <form
            action={async () => {
              await logoutAction();
              router.push("/");
              router.refresh();
            }}
          >
            <button
              type="submit"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-navy-900"
              aria-label={t.nav.logout}
              title={t.nav.logout}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <div className="hidden items-center gap-2 lg:flex">
          <Link href="/login" className={cn("px-3 py-2 text-sm font-semibold text-navy-900 hover:text-teal-700")}>
            {t.nav.login}
          </Link>
          <Link
            href="/register"
            className="rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
          >
            {t.nav.register}
          </Link>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-navy-900 lg:hidden"
        aria-label={open ? t.nav.close : t.nav.menu}
        aria-expanded={open}
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 border-b border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-2.5 text-sm font-medium",
                  isActive(item.href) ? "bg-teal-50 text-teal-800" : "text-slate-700",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
            <LanguageSwitcher />
            {role ? (
              <>
                <Link
                  href={role === "admin" ? "/admin" : role === "organization" ? "/organization" : "/dashboard"}
                  onClick={() => setOpen(false)}
                  className="rounded-xl bg-navy-900 px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  {role === "admin" ? t.nav.admin : t.nav.dashboard}
                </Link>
                <form
                  action={async () => {
                    await logoutAction();
                    setOpen(false);
                    router.push("/");
                    router.refresh();
                  }}
                >
                  <button type="submit" className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">
                    {t.nav.logout}
                  </button>
                </form>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login" onClick={() => setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-center text-sm font-semibold text-navy-900">
                  {t.nav.login}
                </Link>
                <Link href="/register" onClick={() => setOpen(false)} className="rounded-xl bg-teal-600 px-4 py-2.5 text-center text-sm font-semibold text-white">
                  {t.nav.register}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
