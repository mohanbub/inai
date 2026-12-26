import Link from "next/link";
import { ArrowRight, Inbox } from "lucide-react";
import { Badge } from "./ui/badge";
import { cn } from "@/lib/utils";
import type { Dictionary } from "@/i18n/types";

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl space-y-2">
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">{eyebrow}</p>
        )}
        <h1 className="text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">{title}</h1>
        {subtitle && <p className="text-base leading-relaxed text-slate-600">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "left",
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
}) {
  return (
    <div className={cn("mb-10 space-y-3", align === "center" && "mx-auto max-w-2xl text-center")}>
      {eyebrow && (
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">{eyebrow}</p>
      )}
      <h2 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">{title}</h2>
      {subtitle && <p className="text-slate-600">{subtitle}</p>}
    </div>
  );
}

export function StatGrid({ stats }: { stats: Array<{ label: string; value: number | string }> }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
        >
          <p className="text-3xl font-bold tracking-tight text-navy-900">
            {typeof stat.value === "number" ? stat.value.toLocaleString("en-IN") : stat.value}
          </p>
          <p className="mt-1 text-sm text-slate-600">{stat.label}</p>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-14 text-center">
      <Inbox className="mb-3 h-8 w-8 text-slate-400" />
      <p className="font-medium text-navy-900">{title}</p>
      {hint && <p className="mt-1 max-w-md text-sm text-slate-500">{hint}</p>}
    </div>
  );
}

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800 hover:underline"
    >
      {children} <ArrowRight className="h-3.5 w-3.5" />
    </Link>
  );
}

export function StatusBadge({
  value,
  t,
}: {
  value: string;
  t: Dictionary;
}) {
  const map: Record<string, { label: string; variant: "teal" | "emerald" | "amber" | "rose" | "default" }> = {
    open: { label: t.requests.statusOpen, variant: "teal" },
    in_review: { label: t.requests.statusInReview, variant: "amber" },
    matched: { label: t.requests.statusMatched, variant: "teal" },
    fulfilled: { label: t.requests.statusFulfilled, variant: "emerald" },
    closed: { label: t.requests.statusClosed, variant: "default" },
    draft: { label: t.initiatives.statusDraft, variant: "default" },
    pending_review: { label: t.initiatives.statusPending, variant: "amber" },
    pending: { label: t.organizations.pending, variant: "amber" },
    approved: { label: t.initiatives.statusApproved, variant: "emerald" },
    verified: { label: t.organizations.verified, variant: "emerald" },
    rejected: { label: t.initiatives.statusRejected, variant: "rose" },
    completed: { label: t.initiatives.statusCompleted, variant: "emerald" },
    critical: { label: t.urgencies.critical, variant: "rose" },
    high: { label: t.urgencies.high, variant: "amber" },
    medium: { label: t.urgencies.medium, variant: "teal" },
    low: { label: t.urgencies.low, variant: "default" },
    declined: { label: t.volunteer.statusDeclined, variant: "rose" },
  };
  const entry = map[value] ?? { label: value, variant: "default" as const };
  return <Badge variant={entry.variant}>{entry.label}</Badge>;
}

export function categoryLabel(value: string, t: Dictionary): string {
  const key = value as keyof Dictionary["categories"];
  return t.categories[key] ?? value;
}
