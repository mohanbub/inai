import type { Metadata } from "next";
import Link from "next/link";
import { FileText, Info } from "lucide-react";
import { PageHeader } from "@/components/annai/page-header";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, formatINR, getI18n, pick, type TranslationKey } from "@/lib/i18n";
import {
  fundingMap,
  listPublishedInitiatives,
  listPublishedReports,
} from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Transparency",
  description:
    "Published reports, initiative progress and verified contribution records from the ANNAI platform.",
};

export default async function TransparencyPage() {
  const { t, locale } = await getI18n();
  const supabase = await createClient();

  const [reports, initiatives] = await Promise.all([
    listPublishedReports(supabase),
    listPublishedInitiatives(supabase),
  ]);
  const funding = await fundingMap(
    supabase,
    initiatives.map((initiative) => initiative.id),
  );

  const reportTypeLabel = (type: string) =>
    t(`transparency.reports.type.${type}` as TranslationKey);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 md:py-16">
      <PageHeader
        eyebrow={t("nav.transparency")}
        title={t("transparency.title")}
        lede={t("transparency.lede")}
      />

      <p className="mt-6 flex max-w-3xl gap-2.5 rounded-lg bg-muted px-4 py-3 text-sm leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        {t("transparency.note")}
      </p>

      <section className="mt-12">
        <h2 className="text-2xl font-bold text-primary">{t("transparency.reports.title")}</h2>
        {reports.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
            {t("transparency.reports.empty")}
          </p>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {reports.map((report) => (
              <article
                key={report.id}
                className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                    <FileText className="size-3.5" aria-hidden="true" />
                    {reportTypeLabel(report.report_type)}
                  </span>
                  {report.is_demo ? (
                    <Badge
                      variant="outline"
                      className="border-accent/60 bg-accent/20 text-foreground"
                    >
                      {t("common.demo")}
                    </Badge>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <h3 className="font-heading text-lg font-semibold text-primary">
                    {pick(locale, report.title_en, report.title_ta)}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {pick(locale, report.summary_en, report.summary_ta)}
                  </p>
                </div>

                <dl className="mt-auto grid grid-cols-2 gap-4 border-t border-border pt-4 text-sm">
                  <div>
                    <dt className="text-muted-foreground">{t("transparency.reports.received")}</dt>
                    <dd className="mt-1 font-heading text-lg font-bold text-primary tabular-nums">
                      {formatINR(report.total_received)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">{t("transparency.reports.utilized")}</dt>
                    <dd className="mt-1 font-heading text-lg font-bold text-primary tabular-nums">
                      {formatINR(report.total_utilized)}
                    </dd>
                  </div>
                  {report.period_start || report.period_end ? (
                    <div className="col-span-2 text-xs text-muted-foreground">
                      {t("transparency.reports.period")}:{" "}
                      {report.period_start ? formatDate(report.period_start, locale) : "—"} –{" "}
                      {report.period_end ? formatDate(report.period_end, locale) : "—"}
                    </div>
                  ) : null}
                </dl>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mt-14">
        <h2 className="text-2xl font-bold text-primary">{t("transparency.progress.title")}</h2>
        {initiatives.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
            {t("transparency.progress.empty")}
          </p>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {initiatives.map((initiative) => {
              const goal = Number(initiative.goal_amount ?? 0);
              const raised = Number(funding[initiative.id]?.verified_amount ?? 0);
              const percent = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;
              return (
                <Link
                  key={initiative.id}
                  href={`/initiatives/${initiative.slug}`}
                  className="group rounded-2xl border border-border bg-card p-5 transition-all hover:border-primary/25 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-heading font-semibold text-primary group-hover:underline">
                      {pick(locale, initiative.title_en, initiative.title_ta)}
                    </h3>
                    {initiative.is_demo ? (
                      <Badge
                        variant="outline"
                        className="shrink-0 border-accent/60 bg-accent/20 text-foreground"
                      >
                        {t("common.demo")}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {initiative.location_city}, {initiative.location_district}
                  </p>
                  <div className="mt-4 space-y-1.5">
                    <Progress value={percent} className="h-1.5" aria-label={t("initiative.progress", { percent })} />
                    <p className="text-xs text-muted-foreground">
                      {formatINR(raised)} {t("initiatives.received").toLowerCase()} ·{" "}
                      {t("initiatives.goal")}: {goal > 0 ? formatINR(goal) : "—"}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-14">
        <h2 className="text-2xl font-bold text-primary">{t("transparency.records.title")}</h2>
        <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("transparency.records.initiative")}</TableHead>
                <TableHead className="text-right">{t("transparency.records.contributions")}</TableHead>
                <TableHead className="text-right">{t("transparency.records.verified")}</TableHead>
                <TableHead className="text-right">{t("transparency.records.goal")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {initiatives.map((initiative) => {
                const summary = funding[initiative.id];
                return (
                  <TableRow key={initiative.id}>
                    <TableCell className="font-medium text-foreground">
                      {pick(locale, initiative.title_en, initiative.title_ta)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {summary?.verified_donations ?? 0}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatINR(summary?.verified_amount ?? 0)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(initiative.goal_amount) > 0 ? formatINR(initiative.goal_amount) : "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  );
}
