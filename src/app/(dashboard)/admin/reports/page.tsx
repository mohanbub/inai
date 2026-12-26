import { getDictionary } from "@/i18n";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { PageHeader, StatusBadge, EmptyState } from "@/components/common";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PublishToggleForm, ReportForm, UpdateVerificationForm } from "@/features/admin/admin-forms";
import { formatDate } from "@/lib/utils";

export default async function AdminReportsPage() {
  const admin = await requireAdmin();
  const { t } = await getDictionary();
  const repo = getRepository();
  const [reports, updates] = await Promise.all([repo.listAllReports(), repo.listAllUpdates()]);
  return (
    <div className="space-y-8">
      <PageHeader title={t.admin.reports} subtitle={t.admin.subtitle} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-7 space-y-5">
          <h2 className="text-lg font-semibold text-navy-900">{t.admin.newReport}</h2>
          <ReportForm t={t} district={admin.district} />
        </Card>
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-navy-900">{t.transparency.reportsTitle}</h2>
          {reports.length === 0 ? (
            <EmptyState title={t.common.noResults} />
          ) : (
            reports.map((report) => (
              <Card key={report.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-navy-900">{report.title}</h3>
                  <Badge variant={report.published ? "emerald" : "amber"}>
                    {report.published ? t.admin.publish : t.admin.unpublish}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500">{report.period_label} · {formatDate(report.created_at)}</p>
                <PublishToggleForm t={t} id={report.id} published={report.published} />
              </Card>
            ))
          )}
        </div>
      </div>

      <Card className="p-7 space-y-4">
        <h2 className="text-lg font-semibold text-navy-900">{t.transparency.updatesTitle}</h2>
        {updates.length === 0 ? (
          <EmptyState title={t.common.noResults} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {updates.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div>
                  <p className="font-semibold text-navy-900">{u.title}</p>
                  <p className="text-xs text-slate-500">
                    {u.organization_name} · {u.initiative_title} · {u.progress_percent}%
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge value={u.verification_status} t={t} />
                  {u.verification_status !== "verified" && (
                    <UpdateVerificationForm t={t} id={u.id} />
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
