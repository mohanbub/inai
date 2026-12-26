import type { Metadata } from "next";
import { Mail, MapPin } from "lucide-react";
import { getDictionary } from "@/i18n";
import { PageHeader } from "@/components/common";
import { Card } from "@/components/ui/card";
import { ContactForm } from "@/features/contact/contact-form";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage() {
  const { t } = await getDictionary();
  return (
    <div className="container-page py-14">
      <PageHeader eyebrow="Say hello" title={t.contact.title} subtitle={t.contact.subtitle} />
      <div className="grid gap-10 lg:grid-cols-3">
        <Card className="space-y-5 p-7 lg:col-span-2">
          <ContactForm t={t} />
        </Card>
        <div className="space-y-4">
          <Card className="p-6">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-widest text-teal-700">INAI</h3>
            <div className="space-y-3 text-sm text-slate-700">
              <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-teal-600" /> {t.contact.pilotOffice}</p>
              <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-teal-600" /> contact@inai.org.in</p>
            </div>
          </Card>
          <Card className="p-6 text-sm leading-relaxed text-slate-600">
            <p className="font-semibold text-navy-900">{t.brand.tagline}</p>
            <p className="mt-2">{t.footer.mission}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
