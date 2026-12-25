import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  resubmitInitiativeAction,
  withdrawInitiativeAction,
} from "@/app/actions/organization";
import { FlashBanner } from "@/components/annai/flash-banner";
import { StatusBadge } from "@/components/annai/status-badge";
import { SubmitButton } from "@/components/annai/submit-button";
import { DashboardHeading, EmptyState } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { formatDate, formatINR, getI18n, pick, type TranslationKey } from "@/lib/i18n";
import type { Initiative } from "@/lib/types";

export const metadata: Metadata = { title: "My initiatives" };

type InitiativeRow = Pick<
  Initiative,
  | "id"
  | "slug"
  | "title_en"
  | "title_ta"
  | "status"
  | "review_notes"
  | "goal_amount"
  | "donations_enabled"
  | "is_demo"
  | "location_city"
  | "location_district"
  | "created_at"
>;

export default async function OrgInitiativesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const { supabase, user, organization } = await requireUser(
    "/dashboard/organization/initiatives",
  );
  const { t, locale } = await getI18n();
  const params = await searchParams;

  if (!organization) redirect("/dashboard/organization");

  const { data } = await supabase
    .from("initiatives")
    .select(
      "id, slug, title_en, title_ta, status, review_notes, goal_amount, donations_enabled, is_demo, location_city, location_district, created_at",
    )
    .eq("created_by", user.id)
    .order("created_at", { ascending: false });

  const initiatives = (data as InitiativeRow[] | null) ?? [];

  return (
    <div className="space-y-6">
      <DashboardHeading
        title={t("org.initiative.list")}
        lede={t("org.initiative.lede")}
      >
        {organization.status === "verified" ? (
          <Button asChild className="h-9">
            <Link href="/dashboard/organization/initiatives/new">
              <Plus aria-hidden="true" />
              {t("org.initiative.new")}
            </Link>
          </Button>
        ) : null}
      </DashboardHeading>

      <FlashBanner
        status={params.status}
        error={params.error}
        successMessages={{
          submitted: t("org.initiative.success"),
          updated: t("org.initiative.updated"),
          resubmitted: t("org.initiative.resubmitted"),
          withdrawn: t("org.initiative.withdrawn"),
        }}
      />

      {organization.status !== "verified" ? (
        <p className="rounded-lg border border-accent/50 bg-accent/15 px-4 py-3 text-sm leading-relaxed text-foreground">
          {t("org.initiative.needVerified")}
        </p>
      ) : null}

      {initiatives.length === 0 ? (
        <EmptyState title={t("org.initiative.empty")}>
          {organization.status === "verified" ? (
            <Button asChild className="h-9">
              <Link href="/dashboard/organization/initiatives/new">
                {t("org.initiative.new")}
              </Link>
            </Button>
          ) : null}
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {initiatives.map((initiative) => {
            const editable =
              initiative.status === "pending" || initiative.status === "rejected";
            return (
              <li
                key={initiative.id}
                className="rounded-xl border border-border bg-card p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-base font-semibold text-primary">
                        {pick(locale, initiative.title_en, initiative.title_ta)}
                      </h2>
                      <StatusBadge
                        status={initiative.status}
                        label={t(`status.${initiative.status}` as TranslationKey)}
                      />
                      {initiative.donations_enabled ? (
                        <span className="text-xs text-muted-foreground">
                          {t("admin.initiatives.donationOn")}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {initiative.location_city}, {initiative.location_district} ·{" "}
                      {t("initiatives.goal")}:{" "}
                      {Number(initiative.goal_amount) > 0
                        ? formatINR(initiative.goal_amount)
                        : "—"}{" "}
                      · {formatDate(initiative.created_at, locale)}
                    </p>
                    {initiative.review_notes ? (
                      <div className="mt-2 rounded-lg bg-muted px-3.5 py-2.5">
                        <p className="text-xs font-medium text-muted-foreground">
                          {t("org.initiative.notes")}
                        </p>
                        <p className="mt-0.5 text-sm leading-relaxed text-foreground">
                          {initiative.review_notes}
                        </p>
                      </div>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {initiative.status === "published" ||
                    initiative.status === "completed" ? (
                      <Button asChild variant="outline" className="h-9">
                        <Link href={`/initiatives/${initiative.slug}`}>
                          <ExternalLink aria-hidden="true" />
                          {t("org.initiative.view")}
                        </Link>
                      </Button>
                    ) : null}

                    {editable ? (
                      <Button asChild variant="outline" className="h-9">
                        <Link href={`/dashboard/organization/initiatives/${initiative.id}`}>
                          <Pencil aria-hidden="true" />
                          {t("org.initiative.edit")}
                        </Link>
                      </Button>
                    ) : null}

                    {initiative.status === "rejected" ? (
                      <form action={resubmitInitiativeAction}>
                        <input type="hidden" name="id" value={initiative.id} />
                        <SubmitButton variant="secondary" className="h-9">
                          <RotateCcw aria-hidden="true" />
                          {t("org.initiative.resubmit")}
                        </SubmitButton>
                      </form>
                    ) : null}

                    {editable ? (
                      <form action={withdrawInitiativeAction}>
                        <input type="hidden" name="id" value={initiative.id} />
                        <SubmitButton variant="ghost" className="h-9 text-muted-foreground">
                          <Trash2 aria-hidden="true" />
                          {t("org.initiative.withdraw")}
                        </SubmitButton>
                      </form>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
