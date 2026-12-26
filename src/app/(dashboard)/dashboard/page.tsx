import Link from "next/link";
import { ClipboardList, FileCheck2, HandHeart, Plus, ShieldCheck, Building2, UserRound } from "lucide-react";
import { getDictionary } from "@/i18n";
import { requireUser } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { PageHeader, EmptyState, StatusBadge, StatGrid, categoryLabel } from "@/components/common";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export default async function DashboardPage() {
  const user = await requireUser();
  const { t } = await getDictionary();
  const repo = getRepository();

  const [requests, volunteerApp, org, stats] = await Promise.all([
    repo.listRequestsForUser(user.id),
    repo.getVolunteerApplication(user.id),
    repo.getOrganizationByOwner(user.id),
    repo.getStats(),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={t.dashboard.title}
        title={`${t.dashboard.title}, ${user.full_name.split(" ")[0]}`}
        subtitle={t.dashboard.subtitle}
        action={
          <Button asChild variant="primary">
            <Link href="/requests/new"><Plus className="h-4 w-4" /> {t.home.ctaPrimary}</Link>
          </Button>
        }
      />

      {user.role === "admin" && (
        <div className="space-y-4">
          <StatGrid
            stats={[
              { label: t.home.statOrgs, value: stats.verifiedOrganizations },
              { label: t.home.statInitiatives, value: stats.approvedInitiatives },
              { label: t.home.statRequests, value: stats.openRequests },
              { label: t.home.statReports, value: stats.verifiedReports },
            ]}
          />
          <Button asChild variant="outline"><Link href="/admin"><ShieldCheck className="h-4 w-4" /> {t.nav.admin}</Link></Button>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-3">
        <Card className="p-6">
          <ClipboardList className="mb-3 h-6 w-6 text-teal-700" />
          <p className="text-2xl font-bold text-navy-900">{requests.length}</p>
          <p className="text-sm text-slate-600">{t.dashboard.myRequests}</p>
        </Card>
        <Card className="p-6">
          <HandHeart className="mb-3 h-6 w-6 text-emerald-700" />
          <p className="text-sm font-semibold text-navy-900">{t.dashboard.myVolunteer}</p>
          <p className="mt-2">{volunteerApp ? <StatusBadge value={volunteerApp.status} t={t} /> : <span className="text-xs text-slate-500">{t.common.noResults}</span>}</p>
        </Card>
        <Card className="p-6">
          <Building2 className="mb-3 h-6 w-6 text-navy-700" />
          <p className="text-sm font-semibold text-navy-900">{t.dashboard.myOrganization}</p>
          <p className="mt-2">{org ? <StatusBadge value={org.verification_status} t={t} /> : <span className="text-xs text-slate-500">{t.common.noResults}</span>}</p>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>{t.dashboard.myRequests}</CardTitle>
          <Button asChild variant="ghost" size="sm"><Link href="/requests">{t.common.viewDetails}</Link></Button>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <EmptyState title={t.requests.empty} />
          ) : (
            <ul className="divide-y divide-slate-100">
              {requests.slice(0, 5).map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div>
                    <Link href={`/requests/${r.id}`} className="font-medium text-navy-900 hover:text-teal-700">
                      {r.title}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {categoryLabel(r.category, t)} · {formatDate(r.created_at)}
                    </p>
                  </div>
                  <StatusBadge value={r.status} t={t} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className="p-6">
        <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-navy-900">
          <UserRound className="h-4 w-4 text-teal-700" /> {t.dashboard.quickActions}
        </h3>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline" size="sm"><Link href="/requests/new">{t.requests.newTitle}</Link></Button>
          <Button asChild variant="outline" size="sm"><Link href="/volunteer/apply">{t.volunteer.applyTitle}</Link></Button>
          {org && <Button asChild variant="outline" size="sm"><Link href="/organization/initiatives"><FileCheck2 className="h-4 w-4" /> {t.organizations.manageInitiatives}</Link></Button>}
          <Button asChild variant="outline" size="sm"><Link href="/profile">{t.dashboard.editProfile}</Link></Button>
        </div>
      </Card>
    </div>
  );
}
