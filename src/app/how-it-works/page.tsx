import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, BookOpen, ShieldCheck, Sparkles } from "lucide-react";
import { getDictionary } from "@/i18n";
import { PageHeader } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "How It Works" };

export default async function HowItWorksPage() {
  const { t } = await getDictionary();
  const steps = [
    { icon: Sparkles, title: t.how.step1Title, body: t.how.step1Body },
    { icon: ShieldCheck, title: t.how.step2Title, body: t.how.step2Body },
    { icon: BadgeCheck, title: t.how.step3Title, body: t.how.step3Body },
    { icon: BookOpen, title: t.how.step4Title, body: t.how.step4Body },
  ];
  return (
    <div className="container-page py-14">
      <PageHeader eyebrow="Process" title={t.how.title} subtitle={t.how.subtitle} />
      <div className="grid gap-6 md:grid-cols-2">
        {steps.map((step, index) => {
          const Icon = step.icon;
          return (
            <Card key={step.title} className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-white">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-4xl font-bold text-slate-200">0{index + 1}</span>
              </div>
              <CardTitle>{step.title}</CardTitle>
              <CardContent className="px-0 pt-3 text-sm leading-relaxed text-slate-600">
                {step.body}
              </CardContent>
            </Card>
          );
        })}
      </div>
      <div className="mt-12 rounded-2xl bg-navy-900 p-8 text-white">
        <h2 className="text-2xl font-bold">{t.home.joinTitle}</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">{t.home.joinBody}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="emerald"><Link href="/register">{t.nav.register}</Link></Button>
          <Button asChild variant="outline" className="border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white">
            <Link href="/requests/new">{t.home.ctaPrimary}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
