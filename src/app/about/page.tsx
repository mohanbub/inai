import type { Metadata } from "next";
import { Compass, Eye, Handshake, Heart, MapPin } from "lucide-react";
import { getDictionary } from "@/i18n";
import { PageHeader } from "@/components/common";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "About" };

export default async function AboutPage() {
  const { t } = await getDictionary();
  const values = [
    { icon: Heart, title: t.about.value1Title, body: t.about.value1Body },
    { icon: Eye, title: t.about.value2Title, body: t.about.value2Body },
    { icon: Handshake, title: t.about.value3Title, body: t.about.value3Body },
    { icon: Compass, title: t.about.value4Title, body: t.about.value4Body },
  ];

  return (
    <div className="container-page py-14">
      <PageHeader eyebrow="INAI" title={t.about.title} subtitle={t.about.subtitle} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-7">
          <CardTitle className="mb-3">{t.about.missionTitle}</CardTitle>
          <p className="leading-relaxed text-slate-600">{t.about.missionBody}</p>
        </Card>
        <Card className="p-7">
          <CardTitle className="mb-3">{t.about.visionTitle}</CardTitle>
          <p className="leading-relaxed text-slate-600">{t.about.visionBody}</p>
        </Card>
      </div>
      <section className="mt-14">
        <h2 className="mb-6 text-2xl font-bold text-navy-900">{t.about.valuesTitle}</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {values.map((v) => {
            const Icon = v.icon;
            return (
              <Card key={v.title}>
                <CardHeader>
                  <Icon className="mb-2 h-6 w-6 text-teal-700" />
                  <CardTitle className="text-base">{v.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-slate-600">{v.body}</CardContent>
              </Card>
            );
          })}
        </div>
      </section>
      <section className="mt-14 rounded-3xl border border-teal-200 bg-teal-50/60 p-8 md:p-12">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-600 text-white">
            <MapPin className="h-6 w-6" />
          </span>
          <div>
            <h2 className="text-2xl font-bold text-navy-900">{t.about.pilotTitle}</h2>
            <p className="mt-3 max-w-3xl leading-relaxed text-slate-700">{t.about.pilotBody}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
