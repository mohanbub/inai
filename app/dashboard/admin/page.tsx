import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DashboardHeading, StatCard } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { formatDate, getI18n, type TranslationKey } from "@/lib/i18n";
import type { AuditLog } from "@/lib/types";

export const metadata: Metadata = { title: "Admin overview" };

export default async function AdminOverviewPage() {
  const { supabase } = await requireAdmin();
  const { t, locale } = await getI18n();

  const [
    users,
    organizations,
    pendingInitiatives,
    publishedInitiatives,
    openRequests,
    pledgedDonations,
    verifiedDonations,
    publishedReports,
    newMessages,
    auditResult,
  ] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("organizations").select("id", { count: "exact", head: true }),
    supabase.from("initiatives").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase
      .from("initiatives")
      .select("id", { count: "exact", head: true })
      .in("status", ["published", "completed"]),
    supabase
      .from("support_requests")
      .select("id", { count: "exact", head: true })
      .in("status", ["submitted", "under_review", "info_requested"]),
    supabase.from("donations").select("id", { count: "exact", head: true }).eq("status", "pledged"),
    supabase.from("donations").select("id", { count: "exact", head: true }).eq("status", "verified"),
    supabase.from("reports").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase
      .from("contact_messages")
      .select("id", { count: "exact", head: true })
      .eq("status", "new"),
    supabase
      .from("audit_logs")
      .select("id, actor_role, action, entity_type, entity_id, created_at")
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  const audit = (auditResult.data as AuditLog[] | null) ?? [];

  const links = [
    { href: "/dashboard/admin/initiatives", label: t("dashboard.nav.adminInitiatives") },
    { href: "/dashboard/admin/organizations", label: t("dashboard.nav.adminOrganizations") },
    { href: "/dashboard/admin/requests", label: t("dashboard.nav.adminRequests") },
    { href: "/dashboard/admin/donations", label: t("dashboard.nav.adminDonations") },
    { href: "/dashboard/admin/reports", label: t("dashboard.nav.adminReports") },
    { href: "/dashboard/admin/messages", label: t("dashboard.nav.adminMessages") },
  ];

  return (
    <div className="space-y-8">
      <DashboardHeading title={t("admin.overview.title")} lede={t("admin.overview.lede")} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label={t("overview.adminPendingInitiatives")}
          value={pendingInitiatives.count ?? 0}
          hint={`${t("home.transparency.statInitiatives")}: ${publishedInitiatives.count ?? 0}`}
        />
        <StatCard label={t("dashboard.nav.adminOrganizations")} value={organizations.count ?? 0} />
        <StatCard label={t("overview.adminOpenRequests")} value={openRequests.count ?? 0} />
        <StatCard
          label={t("overview.adminPledgedDonations")}
          value={pledgedDonations.count ?? 0}
          hint={`${t("status.verified")}: ${verifiedDonations.count ?? 0}`}
        />
        <StatCard label={t("dashboard.nav.adminUsers")} value={users.count ?? 0} />
        <StatCard
          label={t("home.transparency.statReports")}
          value={publishedReports.count ?? 0}
          hint={`${t("admin.messages.title")}: ${newMessages.count ?? 0}`}
        />
      </div>

      <section className="flex flex-wrap gap-2">
        {links.map((link) => (
          <Button key={link.href} asChild variant="outline" className="h-9">
            <Link href={link.href}>
              {link.label}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        ))}
      </section>

      <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-bold text-primary">
            {t("admin.audit.title")}
          </h2>
          <Button asChild variant="ghost" className="h-8 text-sm">
            <Link href="/dashboard/admin/audit">
              {t("common.viewAll")}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
        {audit.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("admin.audit.empty")}</p>
        ) : (
          <ul className="divide-y divide-border text-sm">
            {audit.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                <span className="font-mono text-xs text-muted-foreground">
                  {formatDate(entry.created_at, locale)}
                </span>
                <span className="font-medium text-foreground">{entry.action}</span>
                <span className="text-muted-foreground">
                  {entry.entity_type}
                  {entry.entity_id ? ` · ${entry.entity_id.slice(0, 8)}` : ""}
                </span>
                {entry.actor_role ? (
                  <span className="ml-auto text-xs text-muted-foreground">
                    {["user", "organization", "admin"].includes(entry.actor_role)
                      ? t(`status.${entry.actor_role}` as TranslationKey)
                      : entry.actor_role}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
