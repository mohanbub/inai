import Link from "next/link";
import { getDictionary } from "@/i18n";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { PageHeader, StatGrid } from "@/components/common";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { adminNav, getByPath } from "@/lib/navigation";
import { formatDateTime } from "@/lib/utils";

export default async function AdminOverviewPage() {
  await requireAdmin();
  const { t } = await getDictionary();
  const repo = getRepository();
  const [orgs, inits, requests, volunteers, logs] = await Promise.all([
    repo.listAllOrganizations(),
    repo.listAllInitiatives(),
    repo.listAllRequests(),
    repo.listVolunteerApplications(),
    repo.listAuditLogs(),
  ]);

  const pending = {
    organizations: orgs.filter((o) => o.verification_status === "pending").length,
    initiatives: inits.filter((i) => i.status === "pending_review").length,
    requests: requests.filter((r) => r.status === "open" || r.status === "in_review").length,
    volunteers: volunteers.filter((v) => v.status === "pending").length,
  };

  return (
    <div className="space-y-8">
      <PageHeader eyebrow={t.admin.title} title={t.admin.overview} subtitle={t.admin.subtitle} />
      <StatGrid
        stats={[
          { label: t.admin.pendingReviews, value: pending.organizations + pending.initiatives + pending.requests + pending.volunteers },
          { label: t.admin.organizations, value: orgs.length },
          { label: t.admin.initiatives, value: inits.length },
          { label: t.admin.requests, value: requests.length },
        ]}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {adminNav.slice(1).map((item) => (
          <Link key={item.href} href={item.href}>
            <Card className="p-5 transition-shadow hover:shadow-md">
              <CardTitle className="text-base">{getByPath(t, item.key)}</CardTitle>
              <CardContent className="px-0 pt-2 text-sm text-teal-700">
                {t.common.viewDetails} →
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-navy-900">Audit log</h2>
          <span className="text-xs text-slate-500">{t.admin.auditNote}</span>
        </div>
        {logs.length === 0 ? (
          <p className="text-sm text-slate-500">{t.common.noResults}</p>
        ) : (
          <ul className="divide-y divide-slate-100 text-sm">
            {logs.slice(0, 12).map((log) => (
              <li key={log.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                <span className="font-mono text-xs text-navy-900">{log.action}</span>
                <span className="text-xs text-slate-500">
                  {log.entity_type} · {formatDateTime(log.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
