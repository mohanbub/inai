import type { Metadata } from "next";
import { reportStatusForm } from "@/app/actions/admin";
import { FlashBanner } from "@/components/annai/flash-banner";
import { StatusBadge } from "@/components/annai/status-badge";
import { SubmitButton } from "@/components/annai/submit-button";
import { DashboardHeading, EmptyState, Panel } from "@/components/dashboard/ui";
import { ReportForm } from "@/components/forms/report-form";
import { requireAdmin } from "@/lib/auth";
import {
  formatDate,
  formatINR,
  getI18n,
  pick,
  type TranslationKey,
} from "@/lib/i18n";
import type { Report } from "@/lib/types";

export const metadata: Metadata = { title: "Transparency reports" };

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { t, locale } = await getI18n();
  const params = await searchParams;

  const [{ data: reportData }, { data: initiativeData }] = await Promise.all([
    supabase
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("initiatives")
      .select("id, title_en, title_ta")
      .order("created_at", { ascending: false }),
  ]);

  const reports = (reportData as Report[] | null) ?? [];
  const initiatives = (initiativeData as { id: string; title_en: string; title_ta: string }[] | null) ?? [];

  return (
    <div className="space-y-6">
      <DashboardHeading title={t("admin.reports.title")} lede={t("admin.reports.lede")} />

      <FlashBanner
        status={params.status}
        error={params.error}
        successMessages={{
          published: t("admin.reports.published"),
          unpublished: t("common.saved"),
          deleted: t("admin.reports.deleted"),
        }}
      />

      <Panel title={t("admin.reports.new")}>
        <ReportForm
          initiatives={initiatives.map((initiative) => ({
            id: initiative.id,
            label: pick(locale, initiative.title_en, initiative.title_ta),
          }))}
        />
      </Panel>

      {reports.length === 0 ? (
        <EmptyState title={t("admin.reports.empty")} />
      ) : (
        <ul className="space-y-4">
          {reports.map((report) => (
            <li key={report.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-base font-semibold text-primary">
                      {pick(locale, report.title_en, report.title_ta)}
                    </h2>
                    <StatusBadge
                      status={report.status}
                      label={t(`status.${report.status}` as TranslationKey)}
                    />
                    <span className="text-xs text-muted-foreground">
                      {t(`transparency.reports.type.${report.report_type}` as TranslationKey)}
                    </span>
                  </div>
                  <p className="max-w-2xl text-sm leading-relaxed text-foreground/80">
                    {pick(locale, report.summary_en, report.summary_ta)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("transparency.reports.received")}: {formatINR(report.total_received)} ·{" "}
                    {t("transparency.reports.utilized")}: {formatINR(report.total_utilized)}
                    {report.period_start
                      ? ` · ${formatDate(report.period_start, locale)} – ${
                          report.period_end ? formatDate(report.period_end, locale) : "—"
                        }`
                      : ""}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  {report.status === "published" ? (
                    <form action={reportStatusForm}>
                      <input type="hidden" name="id" value={report.id} />
                      <input type="hidden" name="action" value="unpublish" />
                      <SubmitButton variant="outline" className="h-9">
                        {t("admin.reports.unpublish")}
                      </SubmitButton>
                    </form>
                  ) : (
                    <form action={reportStatusForm}>
                      <input type="hidden" name="id" value={report.id} />
                      <input type="hidden" name="action" value="publish" />
                      <SubmitButton
                        className="h-9 bg-secondary text-secondary-foreground hover:bg-secondary/85"
                      >
                        {t("admin.reports.publish")}
                      </SubmitButton>
                    </form>
                  )}
                  <form action={reportStatusForm}>
                    <input type="hidden" name="id" value={report.id} />
                    <input type="hidden" name="action" value="delete" />
                    <SubmitButton variant="ghost" className="h-9 text-muted-foreground">
                      {t("admin.reports.delete")}
                    </SubmitButton>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
