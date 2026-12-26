"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function DashboardNav({
  items,
  title,
}: {
  items: Array<{ href: string; label: string }>;
  title: string;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label={title} className="space-y-1">
      <p className="px-3 pb-2 text-xs font-bold uppercase tracking-widest text-slate-400">{title}</p>
      {items.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "block rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active ? "bg-teal-50 text-teal-800" : "text-slate-700 hover:bg-slate-100",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
