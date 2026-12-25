"use client";

import { useState } from "react";
import Link from "next/link";
import { LogOut, Menu } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { useI18n } from "@/components/i18n-provider";
import { LocaleSwitcher } from "@/components/annai/locale-switcher";
import { NavLinks, type NavLink } from "@/components/annai/nav-links";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function MobileNav({
  links,
  isAuthed,
}: {
  links: NavLink[];
  isAuthed: boolean;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-9 lg:hidden"
          aria-label={t("nav.openMenu")}
        >
          <Menu className="size-5" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[85vw] max-w-sm gap-0 p-0">
        <SheetHeader className="border-b border-border px-5 py-4">
          <SheetTitle className="font-heading text-left text-lg text-primary">ANNAI</SheetTitle>
          <SheetDescription className="text-left text-sm text-muted-foreground">
            {t("app.tagline")}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-5 py-5">
          <NavLinks
            links={links}
            onNavigate={() => setOpen(false)}
            className="flex flex-col items-start gap-1"
            linkClassName="w-full px-2 py-2.5 text-base after:hidden"
          />

          <div className="flex flex-col gap-2.5 border-t border-border pt-5">
            <Button asChild variant="default" className="h-10 justify-center" onClick={() => setOpen(false)}>
              <Link href="/request-support">{t("nav.requestSupport")}</Link>
            </Button>
            <Button asChild variant="secondary" className="h-10 justify-center" onClick={() => setOpen(false)}>
              <Link href="/donate">{t("nav.donate")}</Link>
            </Button>
            {isAuthed ? (
              <>
                <Button asChild variant="outline" className="h-10 justify-center" onClick={() => setOpen(false)}>
                  <Link href="/dashboard">{t("nav.dashboard")}</Link>
                </Button>
                <form action={signOutAction}>
                  <Button type="submit" variant="ghost" className="h-10 w-full justify-center text-muted-foreground">
                    <LogOut aria-hidden="true" />
                    {t("nav.signOut")}
                  </Button>
                </form>
              </>
            ) : (
              <>
                <Button asChild variant="outline" className="h-10 justify-center" onClick={() => setOpen(false)}>
                  <Link href="/auth/login">{t("nav.signIn")}</Link>
                </Button>
                <Button asChild variant="ghost" className="h-10 justify-center" onClick={() => setOpen(false)}>
                  <Link href="/auth/sign-up">{t("nav.signUp")}</Link>
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border pt-5">
            <span className="text-sm text-muted-foreground">{t("nav.language")}</span>
            <LocaleSwitcher />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
