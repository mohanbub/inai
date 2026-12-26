import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck, HeartHandshake, ShieldCheck, Users } from "lucide-react";
import { getDictionary } from "@/i18n";
import { PageHeader } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Volunteer" };

export default async function VolunteerPage() {
  const { t } = await getDictionary();
  const cards = [
    { icon: Users, title: t.volunteer.benefit1Title, body: t.volunteer.benefit1Body },
    { icon: CalendarCheck, title: t.volunteer.benefit2Title, body: t.volunteer.benefit2Body },
    { icon: ShieldCheck, title: t.volunteer.benefit3Title, body: t.volunteer.benefit3Body },
    { icon: HeartHandshake, title: t.volunteer.benefit4Title, body: t.volunteer.benefit4Body },
  ];
  return (
    <div className="container-page py-14">
      <PageHeader eyebrow="Get involved" title={t.volunteer.title} subtitle={t.volunteer.subtitle} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.title}>
              <CardHeader>
                <Icon className="mb-2 h-6 w-6 text-teal-700" />
                <CardTitle className="text-base">{c.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-600">{c.body}</CardContent>
            </Card>
          );
        })}
      </div>
      <div className="mt-12 rounded-3xl bg-navy-900 p-8 text-white md:p-12">
        <h2 className="text-2xl font-bold">{t.volunteer.applyTitle}</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">{t.volunteer.applyBody}</p>
        <Button asChild variant="emerald" size="lg" className="mt-6">
          <Link href="/volunteer/apply">{t.volunteer.submit}</Link>
        </Button>
      </div>
    </div>
  );
}
