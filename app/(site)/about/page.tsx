import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Eye, Target } from "lucide-react";
import { PageHeader } from "@/components/annai/page-header";
import { Button } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "About ANNAI",
  description:
    "ANNAI is a social enterprise piloting in Tiruvannamalai, Tamil Nadu — connecting community assistance requests with verified initiatives and transparent reporting.",
};

export default async function AboutPage() {
  const { t } = await getI18n();

  const objectives = [
    t("about.objectives.1"),
    t("about.objectives.2"),
    t("about.objectives.3"),
    t("about.objectives.4"),
  ];

  const modelPoints = [
    t("about.model.point1"),
    t("about.model.point2"),
    t("about.model.point3"),
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 md:py-16">
      <PageHeader
        eyebrow={t("footer.pilot")}
        title={t("about.title")}
        lede={t("about.lede")}
      />

      <section className="mt-12 grid gap-5 md:grid-cols-2">
        <article className="rounded-2xl border border-border bg-card p-7">
          <span className="flex size-11 items-center justify-center rounded-lg bg-secondary/15 text-secondary">
            <Eye className="size-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-heading text-xl font-bold text-primary">
            {t("about.vision.title")}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-foreground/85">
            {t("about.vision.body")}
          </p>
        </article>
        <article className="rounded-2xl border border-border bg-card p-7">
          <span className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Target className="size-5" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-heading text-xl font-bold text-primary">
            {t("about.mission.title")}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-foreground/85">
            {t("about.mission.body")}
          </p>
        </article>
      </section>

      <section className="mt-16 grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:gap-14">
        <h2 className="text-2xl font-bold text-primary">{t("about.objectives.title")}</h2>
        <ul className="space-y-4">
          {objectives.map((objective) => (
            <li key={objective} className="flex gap-3.5 text-base leading-relaxed text-foreground/85">
              <span
                className="mt-2 size-2 shrink-0 rounded-[2px] bg-accent"
                aria-hidden="true"
              />
              {objective}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16 rounded-2xl bg-primary p-8 text-primary-foreground sm:p-10">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
          <div className="space-y-4">
            <h2 className="font-heading text-2xl font-bold text-primary-foreground">
              {t("about.model.title")}
            </h2>
            <p className="text-base leading-relaxed text-primary-foreground/80">
              {t("about.model.body")}
            </p>
          </div>
          <div className="space-y-5">
            <ul className="space-y-3">
              {modelPoints.map((point) => (
                <li
                  key={point}
                  className="flex gap-3 border-t border-primary-foreground/15 pt-3 text-sm leading-relaxed text-primary-foreground/90"
                >
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
            <div className="rounded-xl border border-primary-foreground/15 bg-primary-foreground/5 p-5">
              <h3 className="font-heading text-base font-semibold text-primary-foreground">
                {t("about.funding.title")}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-primary-foreground/80">
                {t("about.funding.body")}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-16 rounded-2xl border border-accent/50 bg-accent/15 p-8 sm:p-10">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl space-y-2">
            <h2 className="text-2xl font-bold text-primary">{t("about.cta.title")}</h2>
            <p className="text-base leading-relaxed text-foreground/80">{t("about.cta.body")}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild className="h-10 px-4">
              <Link href="/initiatives">
                {t("home.hero.primary")}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-10 border-primary/25 bg-card px-4">
              <Link href="/contact">{t("about.cta.contact")}</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
