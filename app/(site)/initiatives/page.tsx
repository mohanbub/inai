import type { Metadata } from "next";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { InitiativeCard } from "@/components/annai/initiative-card";
import { PageHeader } from "@/components/annai/page-header";
import { Button } from "@/components/ui/button";
import { getI18n, pick } from "@/lib/i18n";
import {
  fundingMap,
  listCategories,
  listDistricts,
  listPublishedInitiatives,
} from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Explore initiatives",
  description:
    "Browse published community initiatives across Tamil Nadu. Filter by category, district or search term.",
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const controlClass =
  "flex h-10 w-full rounded-lg border border-input bg-card px-3 py-1 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export default async function InitiativesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; district?: string }>;
}) {
  const params = await searchParams;
  const { t, locale } = await getI18n();
  const supabase = await createClient();

  const search = typeof params.q === "string" ? params.q.trim().slice(0, 120) : "";
  const categoryId =
    typeof params.category === "string" && UUID_RE.test(params.category)
      ? params.category
      : "";
  const district =
    typeof params.district === "string" ? params.district.trim().slice(0, 80) : "";

  const [categories, districts, initiatives] = await Promise.all([
    listCategories(supabase),
    listDistricts(supabase),
    listPublishedInitiatives(supabase, {
      search: search || undefined,
      categoryId: categoryId || undefined,
      district: district || undefined,
    }),
  ]);

  const funding = await fundingMap(
    supabase,
    initiatives.map((initiative) => initiative.id),
  );

  const hasFilters = Boolean(search || categoryId || district);
  const countLabel =
    initiatives.length === 1
      ? t("initiatives.resultsOne")
      : t("initiatives.results", { count: initiatives.length });

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 md:py-16">
      <PageHeader
        eyebrow={t("nav.initiatives")}
        title={t("initiatives.title")}
        lede={t("initiatives.lede")}
      />

      <form method="get" action="/initiatives" className="mt-8 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[1.6fr_1fr_1fr_auto] lg:items-end">
          <div className="space-y-1.5">
            <label htmlFor="filter-q" className="text-xs font-medium text-muted-foreground">
              {t("common.search")}
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                id="filter-q"
                name="q"
                type="search"
                defaultValue={search}
                placeholder={t("initiatives.searchPlaceholder")}
                className={`${controlClass} pl-9`}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-category" className="text-xs font-medium text-muted-foreground">
              {t("initiatives.category")}
            </label>
            <select
              id="filter-category"
              name="category"
              defaultValue={categoryId}
              className={controlClass}
            >
              <option value="">{t("common.all")}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {pick(locale, category.name_en, category.name_ta)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="filter-district" className="text-xs font-medium text-muted-foreground">
              {t("initiatives.district")}
            </label>
            <select
              id="filter-district"
              name="district"
              defaultValue={district}
              className={controlClass}
            >
              <option value="">{t("common.allDistricts")}</option>
              {districts.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Button type="submit" className="h-10 px-4">
              {t("initiatives.apply")}
            </Button>
            {hasFilters ? (
              <Button asChild variant="ghost" className="h-10 px-3">
                <Link href="/initiatives">
                  <X aria-hidden="true" />
                  {t("initiatives.clear")}
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      </form>

      <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
        {countLabel}
      </p>

      {initiatives.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-border bg-card p-10 text-center">
          <p className="font-heading text-lg font-semibold text-primary">
            {t("initiatives.empty")}
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {t("initiatives.emptyHint")}
          </p>
          {hasFilters ? (
            <Button asChild variant="outline" className="mt-5">
              <Link href="/initiatives">{t("initiatives.clear")}</Link>
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {initiatives.map((initiative) => (
            <InitiativeCard
              key={initiative.id}
              initiative={initiative}
              category={initiative.categories}
              funding={funding[initiative.id]}
              locale={locale}
              t={t}
            />
          ))}
        </div>
      )}
    </div>
  );
}
