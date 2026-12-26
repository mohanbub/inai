import type { Metadata } from "next";
import { BadgeCheck, FileText, Landmark } from "lucide-react";
import { getDictionary } from "@/i18n";
import { getRepository } from "@/lib/data";
import { PageHeader, EmptyState, StatGrid } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Card, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Transparency" };
export const dynamic = "force-dynamic";

export default async function TransparencyPage() {
  const { t } = await getDictionary();
  const repo = getRepository();
  const [reports, updates, stats] = await Promise.all([
    repo.listPublishedReports(),
    repo.listVerifiedUpdates(),
    repo.getStats(),
  ]);

  return (
    <div className="container-page py-14 space-y-14">
      <PageHeader eyebrow="Open records" title={t.transparency.title} subtitle={t.transparency.subtitle} />

      <section className="space-y-5">
        <h2 className="text-xl font-bold text-navy-900">{t.transparency.metrics}</h2>
        <StatGrid
          stats={[
            { label: t.home.statOrgs, value: stats.verifiedOrganizations },
            { label: t.home.statInitiatives, value: stats.approvedInitiatives },
            { label: t.home.statReports, value: stats.verifiedReports },
            { label: t.initiatives.targetBeneficiaries, value: stats.beneficiariesReached },
          ]}
        />
      </section>

      <section className="space-y-5">
        <h2 className="flex items-center gap-2 text-xl font-bold text-navy-900">
          <FileText className="h-5 w-5 text-teal-700" /> {t.transparency.reportsTitle}
        </h2>
        {reports.length === 0 ? (
          <EmptyState title={t.transparency.noReports} />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {reports.map((report) => (
              <Card key={report.id} className="p-6">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <Badge variant="teal">{report.period_label}</Badge>
                  <span className="text-xs text-slate-500">{formatDate(report.created_at)}</span>
                </div>
                <CardTitle>{report.title}</CardTitle>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{report.summary}</p>
                <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                  {Object.entries(report.metrics).map(([key, value]) => (
                    <div key={key} className="rounded-xl bg-slate-50 px-3 py-2">
                      <dt className="text-xs text-slate-500">{key}</dt>
                      <dd className="text-lg font-bold text-navy-900">{String(value)}</dd>
                    </div>
                  ))}
                </dl>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-5">
        <h2 className="flex items-center gap-2 text-xl font-bold text-navy-900">
          <BadgeCheck className="h-5 w-5 text-teal-700" /> {t.transparency.updatesTitle}
        </h2>
        {updates.length === 0 ? (
          <EmptyState title={t.transparency.noUpdates} />
        ) : (
          <div className="space-y-4">
            {updates.map((u) => (
              <Card key={u.id} className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-teal-700">{u.organization_name} · {u.initiative_title}</p>
                    <CardTitle className="mt-1 text-base">{u.title}</CardTitle>
                  </div>
                  <Badge variant="emerald">{u.progress_percent}%</Badge>
                </div>
                <p className="mt-3 text-sm text-slate-600">{u.body}</p>
                <p className="mt-3 text-xs text-slate-500">
                  {formatDate(u.verified_at ?? u.created_at)}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-amber-200 bg-amber-50/70 p-8">
        <div className="flex items-start gap-4">
          <Landmark className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" />
          <div>
            <h2 className="text-xl font-bold text-navy-900">{t.transparency.financialTitle}</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700">
              {t.transparency.financialBody}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
