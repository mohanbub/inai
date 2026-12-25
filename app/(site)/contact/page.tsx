import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { PageHeader } from "@/components/annai/page-header";
import { ContactForm } from "@/components/forms/contact-form";
import { getI18n } from "@/lib/i18n";
import { getPlatformSettings } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Contact ANNAI",
  description:
    "Questions about the ANNAI pilot, partnerships or a support request? Contact the team in Tiruvannamalai, Tamil Nadu.",
};

export default async function ContactPage() {
  const { t } = await getI18n();
  const supabase = await createClient();
  const settings = await getPlatformSettings(supabase);

  const email = typeof settings.contact_email === "string" ? settings.contact_email : "hello@annai.org";
  const phone = typeof settings.contact_phone === "string" ? settings.contact_phone : "";
  const address =
    typeof settings.contact_address === "string"
      ? settings.contact_address
      : "ANNAI Pilot Office, Tiruvannamalai, Tamil Nadu 606601";

  const faqs = [
    { q: t("contact.faq.q1"), a: t("contact.faq.a1") },
    { q: t("contact.faq.q2"), a: t("contact.faq.a2") },
    { q: t("contact.faq.q3"), a: t("contact.faq.a3") },
    { q: t("contact.faq.q4"), a: t("contact.faq.a4") },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 md:py-16">
      <PageHeader eyebrow={t("nav.contact")} title={t("contact.title")} lede={t("contact.lede")} />

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.3fr_0.7fr] lg:gap-12">
        <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <ContactForm />
        </section>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="font-heading text-lg font-bold text-primary">
              {t("contact.info.title")}
            </h2>
            <dl className="mt-4 space-y-4 text-sm">
              <div className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <dt className="text-muted-foreground">{t("contact.info.email")}</dt>
                  <dd className="font-medium break-all text-foreground">
                    <a href={`mailto:${email}`} className="underline-offset-4 hover:underline">
                      {email}
                    </a>
                  </dd>
                </div>
              </div>
              {phone ? (
                <div className="flex gap-3">
                  <Phone className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <dt className="text-muted-foreground">{t("contact.info.phone")}</dt>
                    <dd className="font-medium text-foreground">
                      <a
                        href={`tel:${phone.replace(/\s+/g, "")}`}
                        className="underline-offset-4 hover:underline"
                      >
                        {phone}
                      </a>
                    </dd>
                  </div>
                </div>
              ) : null}
              <div className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <dt className="text-muted-foreground">{t("contact.info.address")}</dt>
                  <dd className="font-medium text-foreground">{address}</dd>
                </div>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-border bg-card p-6">
            <h2 className="font-heading text-lg font-bold text-primary">
              {t("contact.faq.title")}
            </h2>
            <div className="mt-3 divide-y divide-border">
              {faqs.map((faq) => (
                <details key={faq.q} className="group py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    {faq.q}
                    <span
                      aria-hidden="true"
                      className="text-lg leading-none text-muted-foreground transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{faq.a}</p>
                </details>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
