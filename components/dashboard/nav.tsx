"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { Logo } from "@/components/annai/logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export type NavGroup = { title: string; items: { href: string; label: string }[] };

const EXACT_HREFS = new Set(["/dashboard", "/dashboard/admin", "/dashboard/organization"]);

function isActive(pathname: string, href: string) {
  if (EXACT_HREFS.has(href)) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({
  groups,
  onNavigate,
}: {
  groups: NavGroup[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="px-3 pb-2 font-mono text-[0.65rem] font-medium tracking-[0.16em] text-muted-foreground uppercase">
            {group.title}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground/80 hover:bg-sidebar-accent hover:text-primary",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function DashboardSidebar({
  groups,
  footer,
}: {
  groups: NavGroup[];
  footer: React.ReactNode;
}) {
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
      <div className="flex h-16 items-center border-b border-sidebar-border px-5">
        <Logo href="/" />
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-5">
        <NavList groups={groups} />
      </div>
      <div className="border-t border-sidebar-border p-4">{footer}</div>
    </aside>
  );
}

export function DashboardMobileHeader({
  groups,
  footer,
}: {
  groups: NavGroup[];
  footer: React.ReactNode;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur lg:hidden">
      <Logo href="/" />
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={t("nav.openMenu")}>
            <Menu className="size-5" aria-hidden="true" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-[85vw] max-w-sm gap-0 p-0">
          <SheetHeader className="border-b border-border px-5 py-4">
            <SheetTitle className="text-left font-heading text-lg text-primary">ANNAI</SheetTitle>
            <SheetDescription className="text-left text-sm text-muted-foreground">
              {t("dashboard.title")}
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-3 py-5">
            <NavList groups={groups} onNavigate={() => setOpen(false)} />
          </div>
          <div className="border-t border-border p-4">{footer}</div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
