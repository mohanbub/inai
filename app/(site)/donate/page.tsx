import type { Metadata } from "next";
import Link from "next/link";
import { Info, MapPin, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/annai/page-header";
import { PledgeDialog } from "@/components/forms/pledge-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { getSession } from "@/lib/auth";
import { formatINR, getI18n, pick } from "@/lib/i18n";
import {
  fundingMap,
  getPlatformSettings,
  listPublishedInitiatives,
} from "@/lib/queries";

export const metadata: Metadata = {
  title: "Support an initiative",
  description:
    "Understand how contributions will work on ANNAI and see which verified initiatives are open for support in Tamil Nadu.",
};

export default async function DonatePage() {
  const { t, locale } = await getI18n();
  const { supabase, user, profile } = await getSession();

  const settings = await getPlatformSettings(supabase);
  const fundraisingEnabled = settings.fundraising_enabled === true;

  const published = await listPublishedInitiatives(supabase);
  const eligible = published.filter(
    (initiative) =>
      initiative.donations_enabled && initiative.organizations?.status === "verified",
  );
  const funding = await fundingMap(
    supabase,
    eligible.map((initiative) => initiative.id),
  );

  const steps = [
    t("donate.how.step1"),
    t("donate.how.step2"),
    t("donate.how.step3"),
    t("donate.how.step4"),
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 md:py-16">
      <PageHeader eyebrow={t("nav.donate")} title={t("donate.title")} lede={t("donate.lede")} />

      {!fundraisingEnabled ? (
        <section className="mt-8 flex gap-4 rounded-2xl border border-accent/60 bg-accent/15 p-6">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <Info className="size-5" aria-hidden="true" />
          </span>
          <div className="space-y-1.5">
            <h2 className="font-heading text-lg font-bold text-primary">
              {t("donate.notice.title")}
            </h2>
            <p className="max-w-3xl text-sm leading-relaxed text-foreground/85">
              {t("donate.notice.body")}
            </p>
          </div>
        </section>
      ) : null}

      <section className="mt-12">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-5 text-primary" aria-hidden="true" />
          <h2 className="text-2xl font-bold text-primary">{t("donate.how.title")}</h2>
        </div>
        <ol className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li key={step} className="border-t border-border pt-4">
              <span className="font-mono text-xs font-medium text-secondary">
                {String(index + 1).padStart(2, "0")}
              </span>
              <p className="mt-2 text-sm leading-relaxed text-foreground/85">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14">
        <h2 className="text-2xl font-bold text-primary">{t("donate.eligible.title")}</h2>

        {eligible.length === 0 ? (
          <p className="mt-5 rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
            {t("donate.eligible.empty")}
          </p>
        ) : (
          <ul className="mt-6 space-y-4">
            {eligible.map((initiative) => {
              const title = pick(locale, initiative.title_en, initiative.title_ta);
              const goal = Number(initiative.goal_amount ?? 0);
              const raised = Number(funding[initiative.id]?.verified_amount ?? 0);
              const percent = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;

              return (
                <li
                  key={initiative.id}
                  className="rounded-2xl border border-border bg-card p-5 sm:p-6"
                >
                  <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/initiatives/${initiative.slug}`}
                          className="font-heading text-lg font-semibold text-primary underline-offset-4 hover:underline"
                        >
                          {title}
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
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3.5" aria-hidden="true" />
                          {initiative.location_city}, {initiative.location_district}
                        </span>
                        {initiative.organizations ? (
                          <span>{initiative.organizations.name}</span>
                        ) : null}
                      </p>
                      {goal > 0 ? (
                        <div className="max-w-md space-y-1.5">
                          <Progress value={percent} className="h-1.5" aria-label={t("initiative.progress", { percent })} />
                          <p className="text-xs text-muted-foreground">
                            {formatINR(raised)} {t("initiatives.received").toLowerCase()} ·{" "}
                            {t("initiatives.goal")}: {formatINR(goal)}
                          </p>
                        </div>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {user ? (
                        <PledgeDialog
                          initiativeId={initiative.id}
                          initiativeTitle={title}
                          defaults={{
                            name: profile?.full_name ?? "",
                            email: user.email ?? "",
                          }}
                        />
                      ) : (
                        <Button asChild variant="secondary" className="h-9 px-3.5">
                          <Link href="/auth/login?next=/donate">
                            {t("donate.pledge.signIn")}
                          </Link>
                        </Button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
