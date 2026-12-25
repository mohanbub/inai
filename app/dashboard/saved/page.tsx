import type { Metadata } from "next";
import Link from "next/link";
import { BookmarkX } from "lucide-react";
import { removeSavedInitiative } from "@/app/actions/saved";
import { SubmitButton } from "@/components/annai/submit-button";
import { DashboardHeading, EmptyState } from "@/components/dashboard/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { formatINR, getI18n, pick } from "@/lib/i18n";

export const metadata: Metadata = { title: "Saved initiatives" };

type SavedRow = {
  initiative_id: string;
  initiatives:
    | {
        id: string;
        slug: string;
        title_en: string;
        title_ta: string;
        summary_en: string;
        summary_ta: string;
        location_city: string;
        location_district: string;
        goal_amount: string | number;
        is_demo: boolean;
      }
    | {
        id: string;
        slug: string;
        title_en: string;
        title_ta: string;
        summary_en: string;
        summary_ta: string;
        location_city: string;
        location_district: string;
        goal_amount: string | number;
        is_demo: boolean;
      }[]
    | null;
};

export default async function SavedPage() {
  const { supabase, user } = await requireUser("/dashboard/saved");
  const { t, locale } = await getI18n();

  const { data } = await supabase
    .from("saved_initiatives")
    .select(
      "initiative_id, initiatives(id, slug, title_en, title_ta, summary_en, summary_ta, location_city, location_district, goal_amount, is_demo)",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const rows = ((data as SavedRow[] | null) ?? []).filter((row) =>
    Array.isArray(row.initiatives) ? row.initiatives.length > 0 : Boolean(row.initiatives),
  );

  return (
    <div className="space-y-6">
      <DashboardHeading title={t("saved.title")} lede={t("saved.lede")} />

      {rows.length === 0 ? (
        <EmptyState title={t("saved.empty")}>
          <Button asChild variant="outline" className="h-9">
            <Link href="/initiatives">{t("donations.explore")}</Link>
          </Button>
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {rows.map((row) => {
            const initiative = Array.isArray(row.initiatives)
              ? row.initiatives[0]
              : row.initiatives;
            if (!initiative) return null;
            return (
              <li
                key={row.initiative_id}
                className="rounded-xl border border-border bg-card p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/initiatives/${initiative.slug}`}
                        className="font-heading text-base font-semibold text-primary underline-offset-4 hover:underline"
                      >
                        {pick(locale, initiative.title_en, initiative.title_ta)}
                      </Link>
                      {initiative.is_demo ? (
                        <Badge
                          variant="outline"
                          className="border-accent/60 bg-accent/20 text-foreground"
                        >
                          {t("common.demo")}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {initiative.location_city}, {initiative.location_district}
                      {Number(initiative.goal_amount) > 0
                        ? ` · ${t("initiatives.goal")}: ${formatINR(initiative.goal_amount)}`
                        : ""}
                    </p>
                    <p className="line-clamp-2 text-sm leading-relaxed text-foreground/80">
                      {pick(locale, initiative.summary_en, initiative.summary_ta)}
                    </p>
                  </div>

                  <form action={removeSavedInitiative} className="shrink-0">
                    <input type="hidden" name="initiative_id" value={initiative.id} />
                    <SubmitButton variant="outline" className="h-9">
                      <BookmarkX aria-hidden="true" />
                      {t("saved.remove")}
                    </SubmitButton>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
