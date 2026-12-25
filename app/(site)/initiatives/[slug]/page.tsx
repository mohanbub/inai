import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Building2, MapPin, Users } from "lucide-react";
import { CategoryIcon } from "@/components/annai/category-icon";
import { SaveInitiativeButton } from "@/components/annai/save-initiative-button";
import { StatusBadge } from "@/components/annai/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { getSession } from "@/lib/auth";
import { formatINR, getI18n, pick } from "@/lib/i18n";
import type { Category, FundingSummary, Organization } from "@/lib/types";
import type { InitiativeWithRelations } from "@/lib/queries";

type InitiativeRow = InitiativeWithRelations & {
  categories?: Pick<Category, "name_en" | "name_ta" | "icon"> | null;
  organizations?: Pick<Organization, "name" | "status"> | null;
};

async function loadInitiative(slug: string) {
  const { supabase } = await getSession();
  const { data } = await supabase
    .from("initiatives")
    .select(
      "id, slug, title_en, title_ta, summary_en, summary_ta, description_en, description_ta, category_id, organization_id, created_by, location_city, location_district, state, status, goal_amount, beneficiaries_target, donations_enabled, cover_image_url, is_demo, published_at, created_at, categories(name_en, name_ta, icon), organizations(name, status)",
    )
    .eq("slug", slug)
    .in("status", ["published", "completed"])
    .maybeSingle();
  return { supabase, initiative: (data as InitiativeRow | null) ?? null };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { initiative } = await loadInitiative(slug);
  if (!initiative) return { title: "Initiative not found" };
  return {
    title: initiative.title_en,
    description: initiative.summary_en,
  };
}

export default async function InitiativeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { t, locale } = await getI18n();
  const { supabase, initiative } = await loadInitiative(slug);

  if (!initiative) notFound();

  const [{ data: fundingData }, savedResult] = await Promise.all([
    supabase
      .from("initiative_funding")
      .select("initiative_id, verified_amount, verified_donations, open_pledges")
      .eq("initiative_id", initiative.id)
      .maybeSingle(),
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return { data: null as { initiative_id: string } | null };
      return supabase
        .from("saved_initiatives")
        .select("initiative_id")
        .eq("user_id", user.id)
        .eq("initiative_id", initiative.id)
        .maybeSingle();
    }),
  ]);

  const funding = (fundingData as FundingSummary | null) ?? null;
  const isSaved = Boolean(savedResult.data);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const title = pick(locale, initiative.title_en, initiative.title_ta);
  const summary = pick(locale, initiative.summary_en, initiative.summary_ta);
  const description = pick(locale, initiative.description_en, initiative.description_ta);
  const goal = Number(initiative.goal_amount ?? 0);
  const raised = Number(funding?.verified_amount ?? 0);
  const percent = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;
  const canPledge =
    initiative.status === "published" &&
    initiative.donations_enabled &&
    initiative.organizations?.status === "verified";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 md:py-14">
      <Link
        href="/initiatives"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {t("initiative.back")}
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_340px] lg:gap-14">
        <article className="space-y-8">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {initiative.categories ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground">
                  <CategoryIcon name={initiative.categories.icon} className="size-3.5 text-primary" />
                  {pick(locale, initiative.categories.name_en, initiative.categories.name_ta)}
                </span>
              ) : null}
              <StatusBadge
                status={initiative.status}
                label={t(`status.${initiative.status}` as Parameters<typeof t>[0])}
              />
              {initiative.is_demo ? (
                <Badge
                  variant="outline"
                  className="border-accent/60 bg-accent/20 text-foreground"
                >
                  {t("common.demo")}
                </Badge>
              ) : null}
            </div>

            <h1 className="max-w-2xl text-3xl leading-tight font-bold text-primary sm:text-4xl">
              {title}
            </h1>
            <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">{summary}</p>

            <dl className="flex flex-wrap gap-x-8 gap-y-3 border-t border-border pt-5 text-sm">
              <div className="flex items-center gap-2">
                <dt className="text-muted-foreground">{t("initiative.location")}</dt>
                <dd className="flex items-center gap-1 font-medium text-foreground">
                  <MapPin className="size-4 text-primary" aria-hidden="true" />
                  {initiative.location_city}, {initiative.location_district}
                </dd>
              </div>
              {initiative.beneficiaries_target ? (
                <div className="flex items-center gap-2">
                  <dt className="text-muted-foreground">{t("initiative.beneficiaries")}</dt>
                  <dd className="flex items-center gap-1 font-medium text-foreground">
                    <Users className="size-4 text-primary" aria-hidden="true" />
                    {initiative.beneficiaries_target}
                  </dd>
                </div>
              ) : null}
            </dl>
          </header>

          {initiative.is_demo ? (
            <p className="rounded-lg border border-accent/50 bg-accent/15 px-4 py-3 text-sm leading-relaxed text-foreground">
              {t("initiative.demoNotice")}
            </p>
          ) : null}

          <section className="space-y-3">
            <h2 className="font-heading text-xl font-bold text-primary">
              {t("initiative.about")}
            </h2>
            <div className="space-y-4 text-base leading-relaxed whitespace-pre-line text-foreground/85">
              {description}
            </div>
          </section>

          {initiative.organizations ? (
            <section className="rounded-xl border border-border bg-card p-5">
              <h2 className="font-mono text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
                {t("initiative.organisation")}
              </h2>
              <div className="mt-3 flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Building2 className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-heading font-semibold text-primary">
                    {initiative.organizations.name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("initiative.orgVerified")}
                  </p>
                </div>
              </div>
            </section>
          ) : null}
        </article>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="space-y-5 rounded-2xl border border-border bg-card p-6">
            {goal > 0 ? (
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-heading text-2xl font-bold text-primary tabular-nums">
                    {formatINR(raised)}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    / {formatINR(goal)}
                  </span>
                </div>
                <Progress value={percent} className="h-2" aria-label={t("initiative.progress", { percent })} />
                <p className="text-xs text-muted-foreground">
                  {t("initiative.progress", { percent })} · {t("initiative.received")}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t("initiative.noGoal")}</p>
            )}

            {canPledge ? (
              <Button asChild className="h-10 w-full justify-center bg-accent text-accent-foreground hover:bg-accent/85">
                <Link href="/donate">
                  {t("donate.pledge.open")}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            ) : (
              <p className="rounded-lg bg-muted px-3 py-2.5 text-sm leading-relaxed text-muted-foreground">
                {t("initiative.donationsClosed")}
              </p>
            )}

            {user ? (
              <SaveInitiativeButton initiativeId={initiative.id} initialSaved={isSaved} />
            ) : (
              <Button asChild variant="outline" className="h-10 w-full justify-center">
                <Link href={`/auth/login?next=/initiatives/${initiative.slug}`}>
                  {t("initiative.save")}
                </Link>
              </Button>
            )}

            <Link
              href="/transparency"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              {t("initiative.viewLedger")}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
