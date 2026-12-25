import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { CategoryIcon } from "@/components/annai/category-icon";
import { InitiativeCard } from "@/components/annai/initiative-card";
import { Button } from "@/components/ui/button";
import { getI18n, pick } from "@/lib/i18n";
import {
  fundingMap,
  listCategories,
  listPublishedInitiatives,
} from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const { t, locale } = await getI18n();
  const supabase = await createClient();

  const [categories, featured, ledger, initiativeCount, orgCount, reportCount, districtRows] =
    await Promise.all([
      listCategories(supabase),
      listPublishedInitiatives(supabase, { limit: 3 }),
      listPublishedInitiatives(supabase, { limit: 4 }),
      supabase
        .from("initiatives")
        .select("id", { count: "exact", head: true })
        .in("status", ["published", "completed"]),
      supabase
        .from("organizations")
        .select("id", { count: "exact", head: true })
        .eq("status", "verified"),
      supabase.from("reports").select("id", { count: "exact", head: true }).eq("status", "published"),
      supabase
        .from("initiatives")
        .select("location_district")
        .in("status", ["published", "completed"]),
    ]);

  const funding = await fundingMap(
    supabase,
    featured.map((initiative) => initiative.id),
  );
  const districts = new Set(
    ((districtRows.data as { location_district: string }[] | null) ?? [])
      .map((row) => row.location_district)
      .filter(Boolean),
  );

  const stats = [
    { label: t("home.transparency.statInitiatives"), value: initiativeCount.count ?? 0 },
    { label: t("home.transparency.statOrganisations"), value: orgCount.count ?? 0 },
    { label: t("home.transparency.statDistricts"), value: districts.size },
    { label: t("home.transparency.statReports"), value: reportCount.count ?? 0 },
  ];

  const steps = [
    { number: "01", title: t("home.how.step1.title"), body: t("home.how.step1.body") },
    { number: "02", title: t("home.how.step2.title"), body: t("home.how.step2.body") },
    { number: "03", title: t("home.how.step3.title"), body: t("home.how.step3.body") },
  ];

  const hasDemo = featured.some((initiative) => initiative.is_demo);

  return (
    <>
      <section className="relative overflow-hidden border-b border-border">
        <div
          aria-hidden="true"
          className="ledger-grid pointer-events-none absolute inset-0 -z-10 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
        />
        <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-16">
          <div className="space-y-7">
            <p className="inline-flex items-center gap-2 font-mono text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
              <span className="size-1.5 rounded-full bg-secondary" aria-hidden="true" />
              {t("home.hero.eyebrow")}
            </p>
            <h1 className="max-w-xl text-4xl leading-[1.06] font-extrabold text-primary sm:text-5xl lg:text-[3.4rem]">
              {t("home.hero.title")}
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
              {t("home.hero.body")}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild className="h-11 px-5 text-[0.95rem]">
                <Link href="/initiatives">
                  {t("home.hero.primary")}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="h-11 px-5 text-[0.95rem]">
                <Link href="/request-support">{t("home.hero.secondary")}</Link>
              </Button>
            </div>
          </div>

          <aside
            aria-label={t("home.hero.ledgerTitle")}
            className="rounded-2xl bg-primary p-6 text-primary-foreground shadow-lg shadow-primary/15 sm:p-7"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-heading text-lg font-semibold text-primary-foreground">
                {t("home.hero.ledgerTitle")}
              </h2>
              <span className="font-mono text-[0.65rem] tracking-[0.16em] text-primary-foreground/50 uppercase">
                ANNAI
              </span>
            </div>
            <p className="mt-1 text-sm text-primary-foreground/70">
              {t("home.hero.ledgerHint")}
            </p>

            {ledger.length === 0 ? (
              <p className="mt-6 rounded-lg border border-dashed border-primary-foreground/25 p-4 text-sm text-primary-foreground/80">
                {t("home.hero.ledgerEmpty")}
              </p>
            ) : (
              <ul className="mt-5 divide-y divide-primary-foreground/10 border-t border-primary-foreground/10">
                {ledger.map((initiative) => (
                  <li key={initiative.id}>
                    <Link
                      href={`/initiatives/${initiative.slug}`}
                      className="group flex flex-col gap-1 rounded-md py-3.5 transition-colors hover:bg-primary-foreground/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <span className="flex items-center gap-2 font-mono text-[0.65rem] tracking-[0.14em] text-accent uppercase">
                        {initiative.categories
                          ? pick(locale, initiative.categories.name_en, initiative.categories.name_ta)
                          : t("nav.initiatives")}
                        {initiative.is_demo ? ` · ${t("common.demo")}` : ""}
                      </span>
                      <span className="flex items-center justify-between gap-3 text-[0.95rem] leading-snug font-medium text-primary-foreground">
                        {pick(locale, initiative.title_en, initiative.title_ta)}
                        <ArrowRight
                          className="size-4 shrink-0 text-primary-foreground/40 transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="flex items-center gap-1 text-xs text-primary-foreground/60">
                        <MapPin className="size-3" aria-hidden="true" />
                        {initiative.location_city}, {initiative.location_district}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            <Link
              href="/initiatives"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-accent underline-offset-4 hover:underline"
            >
              {t("home.hero.ledgerViewAll")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </section>

      <section className="border-b border-border bg-card">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-16 sm:px-6 md:grid-cols-[0.85fr_1.15fr] md:gap-14">
          <div className="space-y-3">
            <p className="font-mono text-xs font-medium tracking-[0.18em] text-secondary uppercase">
              {t("home.mission.eyebrow")}
            </p>
            <h2 className="max-w-md text-2xl leading-tight font-bold text-primary sm:text-3xl">
              {t("home.mission.title")}
            </h2>
          </div>
          <div className="space-y-5 text-base leading-relaxed text-foreground/85">
            <p>{t("home.mission.body1")}</p>
            <p>{t("home.mission.body2")}</p>
            <Link
              href="/about"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              {t("nav.about")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section>
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl space-y-3">
            <p className="font-mono text-xs font-medium tracking-[0.18em] text-secondary uppercase">
              {t("home.categories.eyebrow")}
            </p>
            <h2 className="text-2xl font-bold text-primary sm:text-3xl">
              {t("home.categories.title")}
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              {t("home.categories.body")}
            </p>
          </div>

          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <li
                key={category.id}
                className="flex gap-4 rounded-xl border border-border bg-card p-5"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/8 text-primary">
                  <CategoryIcon name={category.icon} className="size-5" />
                </span>
                <div className="space-y-1">
                  <h3 className="font-heading text-base font-semibold text-primary">
                    {pick(locale, category.name_en, category.name_ta)}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {pick(locale, category.description_en, category.description_ta)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-y border-border bg-card">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl space-y-3">
              <p className="font-mono text-xs font-medium tracking-[0.18em] text-secondary uppercase">
                {t("home.featured.eyebrow")}
              </p>
              <h2 className="text-2xl font-bold text-primary sm:text-3xl">
                {t("home.featured.title")}
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                {t("home.featured.body")}
              </p>
            </div>
            <Button asChild variant="outline" className="h-9 shrink-0 self-start md:self-auto">
              <Link href="/initiatives">
                {t("common.viewAll")}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>

          {featured.length === 0 ? (
            <p className="mt-8 rounded-xl border border-dashed border-border bg-background p-8 text-center text-sm text-muted-foreground">
              {t("home.featured.empty")}
            </p>
          ) : (
            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {featured.map((initiative) => (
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

          {hasDemo ? (
            <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
              {t("common.demoHint")}
            </p>
          ) : null}
        </div>
      </section>

      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl space-y-3">
            <p className="font-mono text-xs font-medium tracking-[0.18em] text-accent uppercase">
              {t("home.how.eyebrow")}
            </p>
            <h2 className="text-2xl font-bold text-primary-foreground sm:text-3xl">
              {t("home.how.title")}
            </h2>
          </div>

          <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
            {steps.map((step) => (
              <li key={step.number} className="border-t border-primary-foreground/15 pt-5">
                <span className="font-mono text-sm font-medium text-accent">{step.number}</span>
                <h3 className="mt-2 font-heading text-lg font-semibold text-primary-foreground">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-primary-foreground/75">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section>
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1fr] lg:gap-16">
          <div className="space-y-4">
            <p className="font-mono text-xs font-medium tracking-[0.18em] text-secondary uppercase">
              {t("home.transparency.eyebrow")}
            </p>
            <h2 className="max-w-md text-2xl leading-tight font-bold text-primary sm:text-3xl">
              {t("home.transparency.title")}
            </h2>
            <p className="max-w-lg text-base leading-relaxed text-muted-foreground">
              {t("home.transparency.body")}
            </p>
            <Button asChild variant="outline" className="h-10 px-4">
              <Link href="/transparency">
                {t("home.transparency.cta")}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border">
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col gap-2 bg-card p-6">
                <dt className="text-sm leading-snug text-muted-foreground">{stat.label}</dt>
                <dd className="font-heading text-3xl font-bold text-primary tabular-nums">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="pb-20">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-6 rounded-2xl border border-accent/50 bg-accent/15 p-8 sm:p-10 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl space-y-2">
              <h2 className="text-2xl font-bold text-primary">{t("home.cta.title")}</h2>
              <p className="text-base leading-relaxed text-foreground/80">{t("home.cta.body")}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild className="h-11 px-5">
                <Link href="/request-support">{t("home.cta.support")}</Link>
              </Button>
              <Button asChild variant="outline" className="h-11 border-primary/25 bg-card px-5">
                <Link href="/initiatives">{t("home.cta.initiatives")}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
