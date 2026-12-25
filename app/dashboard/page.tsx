import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BellRing } from "lucide-react";
import { StatusBadge } from "@/components/annai/status-badge";
import { DashboardHeading, StatCard } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { formatDate, getI18n, pick, type TranslationKey } from "@/lib/i18n";
import type { NotificationRow } from "@/lib/types";

export const metadata: Metadata = { title: "Overview" };

export default async function DashboardOverviewPage() {
  const { supabase, user, profile, organization } = await requireUser("/dashboard");
  const { t, locale } = await getI18n();

  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  const [openRequests, savedCount, donationsCount, unreadCount, notificationsResult] =
    await Promise.all([
      supabase
        .from("support_requests")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .in("status", ["submitted", "under_review", "info_requested"]),
      supabase
        .from("saved_initiatives")
        .select("initiative_id", { count: "exact", head: true })
        .eq("user_id", user.id),
      supabase
        .from("donations")
        .select("id", { count: "exact", head: true })
        .eq("donor_id", user.id),
      supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .is("read_at", null),
      supabase
        .from("notifications")
        .select("id, title_en, title_ta, body_en, body_ta, link, type, read_at, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(4),
    ]);

  const notifications = (notificationsResult.data as NotificationRow[] | null) ?? [];

  const adminStats =
    profile.role === "admin"
      ? await Promise.all([
          supabase
            .from("initiatives")
            .select("id", { count: "exact", head: true })
            .eq("status", "pending"),
          supabase
            .from("organizations")
            .select("id", { count: "exact", head: true })
            .eq("status", "pending"),
          supabase
            .from("support_requests")
            .select("id", { count: "exact", head: true })
            .in("status", ["submitted", "under_review", "info_requested"]),
          supabase
            .from("donations")
            .select("id", { count: "exact", head: true })
            .eq("status", "pledged"),
        ])
      : null;

  const displayName = profile.full_name || authUser?.email || "";

  return (
    <div className="space-y-8">
      <DashboardHeading
        title={t("dashboard.welcome", { name: displayName })}
        lede={t("overview.lede")}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t("overview.openRequests")} value={openRequests.count ?? 0} />
        <StatCard label={t("overview.saved")} value={savedCount.count ?? 0} />
        <StatCard label={t("overview.donations")} value={donationsCount.count ?? 0} />
        <StatCard label={t("overview.unread")} value={unreadCount.count ?? 0} />
      </div>

      {profile.role === "organization" && organization ? (
        <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="font-mono text-xs tracking-[0.16em] text-muted-foreground uppercase">
                {t("overview.orgTitle")}
              </p>
              <p className="font-heading text-lg font-semibold text-primary">
                {organization.name}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-muted-foreground">{t("overview.orgStatus")}</span>
              <StatusBadge
                status={organization.status}
                label={t(`org.status.${organization.status}` as TranslationKey)}
              />
              <Button asChild variant="outline" className="h-9">
                <Link href="/dashboard/organization">
                  {t("dashboard.nav.organization")}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      ) : null}

      {profile.role === "admin" && adminStats ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-heading text-lg font-bold text-primary">
              {t("overview.adminTitle")}
            </h2>
            <Button asChild variant="ghost" className="h-8 text-sm">
              <Link href="/dashboard/admin">
                {t("dashboard.nav.admin")}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label={t("overview.adminPendingInitiatives")}
              value={adminStats[0].count ?? 0}
            />
            <StatCard
              label={t("overview.adminPendingOrgs")}
              value={adminStats[1].count ?? 0}
            />
            <StatCard label={t("overview.adminOpenRequests")} value={adminStats[2].count ?? 0} />
            <StatCard
              label={t("overview.adminPledgedDonations")}
              value={adminStats[3].count ?? 0}
            />
          </div>
        </section>
      ) : null}

      <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-primary">
            <BellRing className="size-4" aria-hidden="true" />
            {t("overview.recent")}
          </h2>
          <Button asChild variant="ghost" className="h-8 text-sm">
            <Link href="/dashboard/notifications">
              {t("common.viewAll")}
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {notifications.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            {t("overview.noNotifications")}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {notifications.map((notification) => (
              <li key={notification.id} className="flex flex-col gap-1 py-3">
                <div className="flex items-center gap-2">
                  {!notification.read_at ? (
                    <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                  ) : null}
                  <p className="text-sm font-medium text-foreground">
                    {pick(locale, notification.title_en, notification.title_ta)}
                  </p>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {formatDate(notification.created_at, locale)}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {pick(locale, notification.body_en, notification.body_ta)}
                </p>
                {notification.link ? (
                  <Link
                    href={notification.link}
                    className="w-fit text-sm font-medium text-primary underline-offset-4 hover:underline"
                  >
                    {t("common.view")}
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
