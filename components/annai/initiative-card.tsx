import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CategoryIcon } from "@/components/annai/category-icon";
import {
  formatINR,
  pick,
  type Locale,
  type Translator,
} from "@/lib/i18n";
import type { Category, FundingSummary, Initiative } from "@/lib/types";

export function InitiativeCard({
  initiative,
  category,
  funding,
  locale,
  t,
}: {
  initiative: Initiative;
  category?: Pick<Category, "name_en" | "name_ta" | "icon"> | null;
  funding?: Pick<FundingSummary, "verified_amount"> | null;
  locale: Locale;
  t: Translator;
}) {
  const title = pick(locale, initiative.title_en, initiative.title_ta);
  const summary = pick(locale, initiative.summary_en, initiative.summary_ta);
  const goal = Number(initiative.goal_amount ?? 0);
  const raised = Number(funding?.verified_amount ?? 0);
  const percent = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;

  return (
    <article className="group relative flex flex-col gap-4 rounded-xl border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-md">
      <div className="flex flex-wrap items-center gap-2">
        {category ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground">
            <CategoryIcon name={category.icon} className="size-3.5 text-primary" />
            {pick(locale, category.name_en, category.name_ta)}
          </span>
        ) : null}
        {initiative.is_demo ? (
          <Badge variant="outline" className="border-accent/60 bg-accent/20 text-foreground">
            {t("common.demo")}
          </Badge>
        ) : null}
        {initiative.donations_enabled && initiative.status === "published" ? (
          <span className="ml-auto hidden items-center gap-1.5 text-xs font-medium text-foreground sm:inline-flex">
            <span className="size-1.5 rounded-full bg-secondary" aria-hidden="true" />
            {t("initiatives.open")}
          </span>
        ) : null}
      </div>

      <div className="space-y-2">
        <h3 className="text-lg leading-snug font-semibold text-primary">
          <Link
            href={`/initiatives/${initiative.slug}`}
            className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-2"
          >
            {title}
          </Link>
        </h3>
        <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{summary}</p>
      </div>

      <div className="mt-auto space-y-3">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          <span>
            {initiative.location_city}, {initiative.location_district}
          </span>
        </p>

        {goal > 0 ? (
          <div className="space-y-1.5">
            <Progress value={percent} className="h-1.5" aria-label={t("initiative.progress", { percent })} />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-medium text-foreground">
                {formatINR(raised)} {t("initiatives.received").toLowerCase()}
              </span>
              <span>
                {t("initiatives.goal")}: {formatINR(goal)}
              </span>
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-between border-t border-border/70 pt-3 text-sm font-medium text-primary">
          <span>{t("initiatives.view")}</span>
          <ArrowRight
            className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </div>
      </div>
    </article>
  );
}
