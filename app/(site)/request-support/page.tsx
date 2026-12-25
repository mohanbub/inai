import type { Metadata } from "next";
import Link from "next/link";
import { Clock, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/annai/page-header";
import { SupportRequestForm } from "@/components/forms/support-request-form";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getI18n, pick } from "@/lib/i18n";
import { listCategories } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Request support",
  description:
    "Submit a community assistance request to ANNAI. Every request is reviewed by the ANNAI team and tracked in your dashboard.",
};

export default async function RequestSupportPage() {
  const session = await requireUser("/request-support");
  const { t, locale } = await getI18n();
  const categories = await listCategories(session.supabase);

  const options = categories.map((category) => ({
    id: category.id,
    label: pick(locale, category.name_en, category.name_ta),
  }));

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 md:py-16">
      <PageHeader
        eyebrow={t("nav.requestSupport")}
        title={t("request.title")}
        lede={t("request.lede")}
      />

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_0.6fr] lg:gap-12">
        <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <SupportRequestForm
            categories={options}
            defaults={{
              name: session.profile.full_name ?? "",
              email: session.user.email ?? "",
              city: session.profile.city ?? "Tiruvannamalai",
            }}
          />
        </section>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-border bg-card p-6">
            <span className="flex size-10 items-center justify-center rounded-lg bg-secondary/15 text-secondary">
              <Clock className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-heading text-base font-semibold text-primary">
              {t("home.how.step2.title")}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {t("home.how.step2.body")}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-heading text-base font-semibold text-primary">
              {t("contact.faq.q4")}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {t("contact.faq.a4")}
            </p>
          </div>
          <Button asChild variant="outline" className="h-10 w-full justify-center">
            <Link href="/dashboard/requests">{t("request.success.cta")}</Link>
          </Button>
        </aside>
      </div>
    </div>
  );
}
