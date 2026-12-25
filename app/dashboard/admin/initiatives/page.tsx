import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { reviewInitiativeForm } from "@/app/actions/admin";
import { FlashBanner } from "@/components/annai/flash-banner";
import { StatusBadge } from "@/components/annai/status-badge";
import { SubmitButton } from "@/components/annai/submit-button";
import { DashboardHeading, EmptyState } from "@/components/dashboard/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatINR, getI18n, pick, type TranslationKey } from "@/lib/i18n";
import type { Initiative } from "@/lib/types";

export const metadata: Metadata = { title: "Initiative review" };

type Row = Pick<
  Initiative,
  | "id"
  | "slug"
  | "title_en"
  | "title_ta"
  | "summary_en"
  | "summary_ta"
  | "status"
  | "goal_amount"
  | "donations_enabled"
  | "is_demo"
  | "location_city"
  | "location_district"
  | "review_notes"
  | "created_by"
  | "created_at"
  | "published_at"
> & { organizations?: { name: string } | { name: string }[] | null };

const STATUS_ORDER: Record<string, number> = { pending: 0, rejected: 1, published: 2, completed: 3, archived: 4 };

export default async function AdminInitiativesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { t, locale } = await getI18n();
  const params = await searchParams;

  const { data } = await supabase
    .from("initiatives")
    .select(
      "id, slug, title_en, title_ta, summary_en, summary_ta, status, goal_amount, donations_enabled, is_demo, location_city, location_district, review_notes, created_by, created_at, published_at, organizations(name)",
    )
    .order("created_at", { ascending: false });

  const rows = ((data as Row[] | null) ?? []).slice().sort((a, b) => {
    const order = (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9);
    return order !== 0 ? order : b.created_at.localeCompare(a.created_at);
  });

  const submitterIds = [...new Set(rows.map((row) => row.created_by))];
  const { data: profileData } = submitterIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", submitterIds)
    : { data: [] };
  const submitters = new Map(
    ((profileData as { id: string; full_name: string }[] | null) ?? []).map((p) => [
      p.id,
      p.full_name,
    ]),
  );

  const successMessages: Record<string, string> = {
    approve: t("admin.initiatives.updated"),
    reject: t("admin.initiatives.updated"),
    archive: t("admin.initiatives.updated"),
    complete: t("admin.initiatives.updated"),
    enable_donations: t("admin.initiatives.updated"),
    disable_donations: t("admin.initiatives.updated"),
  };

  return (
    <div className="space-y-6">
      <DashboardHeading
        title={t("admin.initiatives.title")}
        lede={t("admin.initiatives.lede")}
      />

      <FlashBanner status={params.status} error={params.error} successMessages={successMessages} />

      {rows.length === 0 ? (
        <EmptyState title={t("admin.initiatives.empty")} />
      ) : (
        <ul className="space-y-4">
          {rows.map((row) => {
            const organization = Array.isArray(row.organizations)
              ? row.organizations[0]
              : row.organizations;
            return (
              <li key={row.id} className="rounded-xl border border-border bg-card p-5">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-base font-semibold text-primary">
                        {pick(locale, row.title_en, row.title_ta)}
                      </h2>
                      <StatusBadge
                        status={row.status}
                        label={t(`status.${row.status}` as TranslationKey)}
                      />
                      {row.is_demo ? (
                        <Badge
                          variant="outline"
                          className="border-accent/60 bg-accent/20 text-foreground"
                        >
                          {t("common.demo")}
                        </Badge>
                      ) : null}
                      {row.donations_enabled ? (
                        <Badge
                          variant="outline"
                          className="border-secondary/40 bg-secondary/15 text-foreground"
                        >
                          {t("admin.initiatives.donationOn")}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {organization?.name ?? "—"} · {row.location_city}, {row.location_district} ·{" "}
                      {t("initiatives.goal")}:{" "}
                      {Number(row.goal_amount) > 0 ? formatINR(row.goal_amount) : "—"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t("admin.initiatives.by")}:{" "}
                      {submitters.get(row.created_by) || row.created_by.slice(0, 8)} ·{" "}
                      {formatDate(row.created_at, locale)}
                    </p>
                    <p className="line-clamp-2 max-w-2xl text-sm leading-relaxed text-foreground/80">
                      {pick(locale, row.summary_en, row.summary_ta)}
                    </p>
                    {row.review_notes ? (
                      <p className="max-w-2xl rounded-lg bg-muted px-3.5 py-2 text-sm text-foreground">
                        <span className="font-medium">{t("admin.initiatives.notes")}: </span>
                        {row.review_notes}
                      </p>
                    ) : null}
                  </div>

                  {(row.status === "published" || row.status === "completed") ? (
                    <Button asChild variant="outline" className="h-9 shrink-0">
                      <Link href={`/initiatives/${row.slug}`}>
                        <ExternalLink aria-hidden="true" />
                        {t("org.initiative.view")}
                      </Link>
                    </Button>
                  ) : null}
                </div>

                <form action={reviewInitiativeForm} className="mt-4 space-y-3 border-t border-border pt-4">
                  <input type="hidden" name="id" value={row.id} />
                  <label htmlFor={`notes-${row.id}`} className="text-xs font-medium text-muted-foreground">
                    {t("admin.initiatives.notes")}
                  </label>
                  <Textarea
                    id={`notes-${row.id}`}
                    name="notes"
                    rows={2}
                    placeholder={t("admin.initiatives.notes")}
                  />
                  <div className="flex flex-wrap gap-2">
                    {row.status === "pending" || row.status === "rejected" || row.status === "archived" ? (
                      <>
                        <SubmitButton
                          name="decision"
                          value="approve"
                          className="h-9 bg-secondary text-secondary-foreground hover:bg-secondary/85"
                        >
                          {t("admin.initiatives.approve")}
                        </SubmitButton>
                        {row.status !== "rejected" ? (
                          <SubmitButton name="decision" value="reject" variant="destructive" className="h-9">
                            {t("admin.initiatives.reject")}
                          </SubmitButton>
                        ) : null}
                      </>
                    ) : null}

                    {row.status === "published" ? (
                      <>
                        {row.donations_enabled ? (
                          <SubmitButton name="decision" value="disable_donations" variant="outline" className="h-9">
                            {t("admin.initiatives.disableDonations")}
                          </SubmitButton>
                        ) : (
                          <SubmitButton name="decision" value="enable_donations" variant="outline" className="h-9">
                            {t("admin.initiatives.enableDonations")}
                          </SubmitButton>
                        )}
                        <SubmitButton name="decision" value="complete" variant="outline" className="h-9">
                          {t("admin.initiatives.complete")}
                        </SubmitButton>
                      </>
                    ) : null}

                    {row.status === "published" || row.status === "completed" || row.status === "pending" ? (
                      <SubmitButton name="decision" value="archive" variant="ghost" className="h-9 text-muted-foreground">
                        {t("admin.initiatives.archive")}
                      </SubmitButton>
                    ) : null}
                  </div>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
