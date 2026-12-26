import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Building2,
  HeartHandshake,
  HandHeart,
  ShieldCheck,
  Sparkles,
  Users,
  ClipboardList,
  MapPin,
} from "lucide-react";
import { getDictionary } from "@/i18n";
import { getRepository } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SectionHeading, StatGrid, TextLink, StatusBadge, categoryLabel } from "@/components/common";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { t } = await getDictionary();
  const repo = getRepository();
  const [stats, initiatives, requests] = await Promise.all([
    repo.getStats(),
    repo.listPublicInitiatives(),
    repo.listPublicRequests(),
  ]);

  const pillars = [
    {
      icon: ClipboardList,
      title: t.requests.newTitle,
      body: t.home.pillar1Body,
      href: "/requests/new",
      accent: "bg-teal-50 text-teal-700",
    },
    {
      icon: HandHeart,
      title: t.nav.volunteer,
      body: t.home.pillar2Body,
      href: "/volunteer",
      accent: "bg-emerald-50 text-emerald-700",
    },
    {
      icon: Building2,
      title: t.nav.organizations,
      body: t.home.pillar3Body,
      href: "/organizations",
      accent: "bg-sky-50 text-sky-700",
    },
    {
      icon: ShieldCheck,
      title: t.nav.transparency,
      body: t.home.pillar4Body,
      href: "/transparency",
      accent: "bg-amber-50 text-amber-700",
    },
  ];

  const steps = [t.how.step1Title, t.how.step2Title, t.how.step3Title, t.how.step4Title];
  const stepBodies = [t.how.step1Body, t.how.step2Body, t.how.step3Body, t.how.step4Body];
  const stepIcons = [Sparkles, BadgeCheck, Users, BookOpen];

  return (
    <>
      {/* Hero */}
      <section className="hero-grid relative overflow-hidden text-white">
        <div className="container-page relative grid gap-12 py-20 lg:grid-cols-12 lg:items-center lg:py-28">
          <div className="space-y-7 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-teal-200">
              <MapPin className="h-3.5 w-3.5" /> {t.brand.pilot}
            </div>
            <h1 className="max-w-3xl text-4xl font-bold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
              {t.home.title}
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              {t.home.subtitle}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild size="lg" variant="emerald">
                <Link href="/requests/new">
                  {t.home.ctaPrimary} <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white"
              >
                <Link href="/initiatives">{t.home.ctaSecondary}</Link>
              </Button>
            </div>
            <p className="inline-flex items-center gap-2 text-sm font-medium text-teal-200">
              <HeartHandshake className="h-4 w-4" /> {t.brand.tagline}
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-md sm:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-200">
                {t.home.trustTitle}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">{t.home.trustBody}</p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {[
                  { label: t.home.statOrgs, value: stats.verifiedOrganizations },
                  { label: t.home.statInitiatives, value: stats.approvedInitiatives },
                  { label: t.home.statRequests, value: stats.openRequests },
                  { label: t.home.statReports, value: stats.verifiedReports },
                ].map((item) => (
                  <div key={item.label} className="rounded-2xl bg-navy-950/40 p-4">
                    <p className="text-2xl font-bold text-white">{item.value}</p>
                    <p className="mt-0.5 text-xs text-slate-300">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="container-page -mt-8 relative z-10">
        <StatGrid
          stats={[
            { label: t.home.statOrgs, value: stats.verifiedOrganizations },
            { label: t.home.statInitiatives, value: stats.approvedInitiatives },
            { label: t.home.statRequests, value: stats.openRequests },
            { label: t.home.statReports, value: stats.verifiedReports },
          ]}
        />
      </section>

      {/* Pillars */}
      <section className="container-page py-20">
        <SectionHeading eyebrow="INAI" title={t.home.pillarsTitle} subtitle={t.home.pillarsSubtitle} align="center" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card key={pillar.title} className="group transition-shadow hover:shadow-md">
                <CardHeader>
                  <div className={`mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl ${pillar.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle>{pillar.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm leading-relaxed text-slate-600">{pillar.body}</p>
                  <TextLink href={pillar.href}>{t.common.viewDetails}</TextLink>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-slate-200 bg-white py-20">
        <div className="container-page">
          <SectionHeading eyebrow={t.home.eyebrowProcess} title={t.how.title} subtitle={t.how.subtitle} align="center" />
          <div className="grid gap-6 md:grid-cols-4">
            {steps.map((title, index) => {
              const Icon = stepIcons[index];
              return (
                <div key={title} className="relative">
                  <div className="mb-4 flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-navy-900 text-white">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-3xl font-bold text-slate-200">0{index + 1}</span>
                  </div>
                  <h3 className="text-base font-semibold text-navy-900">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{stepBodies[index]}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-10 text-center">
            <Button asChild variant="outline">
              <Link href="/how-it-works">{t.common.viewDetails} <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Featured initiatives */}
      <section className="container-page py-20">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow={t.home.eyebrowCommunity}
            title={t.home.featuredTitle}
            subtitle={t.home.featuredSubtitle}
          />
          <TextLink href="/initiatives">{t.home.viewAll}</TextLink>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {initiatives.slice(0, 3).map((initiative) => (
            <Card key={initiative.id} className="flex flex-col overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-teal-500 to-emerald-500" />
              <CardHeader className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="teal">{categoryLabel(initiative.category, t)}</Badge>
                  <StatusBadge value={initiative.status} t={t} />
                </div>
                <CardTitle className="leading-snug">
                  <Link href={`/initiatives/${initiative.id}`} className="hover:text-teal-700">
                    {initiative.title}
                  </Link>
                </CardTitle>
                <p className="text-sm text-slate-600">{initiative.summary}</p>
              </CardHeader>
              <CardContent className="mt-auto space-y-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <p className="font-medium text-navy-900">
                  {t.initiatives.by} {initiative.organization?.name ?? "INAI"}
                </p>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {initiative.district}
                  </span>
                  <span>{formatDate(initiative.created_at)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Open needs */}
      {requests.length > 0 && (
        <section className="border-t border-slate-200 bg-white py-20">
          <div className="container-page grid gap-10 lg:grid-cols-3">
            <div className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">{t.home.eyebrowSupport}</p>
              <h2 className="text-2xl font-bold text-navy-900 sm:text-3xl">{t.requests.openPublic}</h2>
              <p className="text-sm leading-relaxed text-slate-600">{t.home.openNeedsBody}</p>
              <Button asChild variant="primary">
                <Link href="/requests/new">{t.home.ctaPrimary}</Link>
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
              {requests.slice(0, 4).map((request) => (
                <Card key={request.id} className="p-5">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <Badge variant="teal">{categoryLabel(request.category, t)}</Badge>
                    <StatusBadge value={request.urgency} t={t} />
                  </div>
                  <h3 className="font-semibold text-navy-900">{request.title}</h3>
                  <p className="mt-2 line-clamp-3 text-sm text-slate-600">{request.description}</p>
                  <p className="mt-3 text-xs text-slate-500">
                    {request.district} · {formatDate(request.created_at)}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="container-page py-20">
        <div className="hero-grid rounded-3xl px-6 py-14 text-center text-white sm:px-12">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.home.joinTitle}</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-300">{t.home.joinBody}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" variant="emerald">
              <Link href="/register">{t.nav.register}</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white">
              <Link href="/volunteer">{t.nav.volunteer}</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
