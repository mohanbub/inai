import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import {
  DashboardMobileHeader,
  DashboardSidebar,
  type NavGroup,
} from "@/components/dashboard/nav";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getI18n, type TranslationKey } from "@/lib/i18n";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await requireUser("/dashboard");
  const { t } = await getI18n();

  const groups: NavGroup[] = [
    {
      title: t("dashboard.section.you"),
      items: [
        { href: "/dashboard", label: t("dashboard.nav.overview") },
        { href: "/dashboard/requests", label: t("dashboard.nav.requests") },
        { href: "/dashboard/donations", label: t("dashboard.nav.donations") },
        { href: "/dashboard/saved", label: t("dashboard.nav.saved") },
        { href: "/dashboard/notifications", label: t("dashboard.nav.notifications") },
        { href: "/dashboard/profile", label: t("dashboard.nav.profile") },
      ],
    },
  ];

  if (profile.role === "organization") {
    groups.push({
      title: t("dashboard.section.organisation"),
      items: [
        { href: "/dashboard/organization", label: t("dashboard.nav.organization") },
        {
          href: "/dashboard/organization/initiatives/new",
          label: t("dashboard.nav.orgNew"),
        },
        {
          href: "/dashboard/organization/initiatives",
          label: t("dashboard.nav.orgInitiatives"),
        },
      ],
    });
  }

  if (profile.role === "admin") {
    groups.push({
      title: t("dashboard.section.admin"),
      items: [
        { href: "/dashboard/admin", label: t("dashboard.nav.admin") },
        { href: "/dashboard/admin/initiatives", label: t("dashboard.nav.adminInitiatives") },
        { href: "/dashboard/admin/organizations", label: t("dashboard.nav.adminOrganizations") },
        { href: "/dashboard/admin/requests", label: t("dashboard.nav.adminRequests") },
        { href: "/dashboard/admin/donations", label: t("dashboard.nav.adminDonations") },
        { href: "/dashboard/admin/reports", label: t("dashboard.nav.adminReports") },
        { href: "/dashboard/admin/messages", label: t("dashboard.nav.adminMessages") },
        { href: "/dashboard/admin/users", label: t("dashboard.nav.adminUsers") },
        { href: "/dashboard/admin/audit", label: t("dashboard.nav.adminAudit") },
      ],
    });
  }

  groups.push({
    title: t("nav.menu"),
    items: [{ href: "/", label: t("dashboard.nav.site") }],
  });

  const footer = (
    <div className="space-y-3">
      <div className="space-y-1">
        <p className="truncate text-sm font-semibold text-foreground">
          {profile.full_name || user.email}
        </p>
        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        <p className="inline-flex rounded-full bg-primary/10 px-2 py-0.5 text-[0.7rem] font-medium text-primary">
          {t(`status.${profile.role}` as TranslationKey)}
        </p>
      </div>
      <form action={signOutAction}>
        <Button
          type="submit"
          variant="outline"
          className="h-9 w-full justify-center text-sm"
        >
          <LogOut aria-hidden="true" />
          {t("nav.signOut")}
        </Button>
      </form>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      <DashboardSidebar groups={groups} footer={footer} />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <DashboardMobileHeader groups={groups} footer={footer} />
        <main id="main" className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <div className="mx-auto w-full max-w-5xl">{children}</div>
        </main>
        <footer className="border-t border-border px-4 py-4 text-xs text-muted-foreground sm:px-6 lg:px-10">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2">
            <span>{t("footer.pilot")}</span>
            <span>{t("footer.tagline")}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
