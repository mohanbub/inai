import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck, Calendar, MapPin, Users } from "lucide-react";
import { getDictionary } from "@/i18n";
import { getRepository } from "@/lib/data";
import { StatusBadge, categoryLabel, EmptyState } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const initiative = await getRepository().getInitiative(id);
  return { title: initiative?.title ?? "Initiative" };
}

export default async function InitiativeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { t } = await getDictionary();
  const repo = getRepository();
  const initiative = await repo.getInitiative(id);
  if (!initiative) notFound();
  const updates = await repo.listUpdates(id, true);

  return (
    <div className="container-page py-14">
      <Link href="/initiatives" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline">
        <ArrowLeft className="h-4 w-4" /> {t.initiatives.title}
      </Link>
      <div className="grid gap-10 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge variant="teal">{categoryLabel(initiative.category, t)}</Badge>
              <StatusBadge value={initiative.status} t={t} />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
              {initiative.title}
            </h1>
            <p className="text-lg leading-relaxed text-slate-700">{initiative.summary}</p>
          </div>
          <Card className="p-7">
            <h2 className="mb-4 text-lg font-semibold text-navy-900">{t.initiatives.description}</h2>
            <p className="whitespace-pre-line leading-relaxed text-slate-700">{initiative.description}</p>
          </Card>
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-navy-900">{t.initiatives.progressReports}</h2>
            {updates.length === 0 ? (
              <EmptyState title={t.initiatives.noReports} />
            ) : (
              <div className="space-y-4">
                {updates.map((update) => (
                  <Card key={update.id}>
                    <CardHeader className="pb-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <CardTitle className="text-base">{update.title}</CardTitle>
                        <Badge variant="emerald" className="gap-1">
                          <BadgeCheck className="h-3.5 w-3.5" /> {update.progress_percent}%
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500">{formatDate(update.created_at)}</p>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed text-slate-700">{update.body}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
        <aside className="space-y-5">
          <Card className="p-6">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-widest text-teal-700">
              {t.initiatives.by}
            </h3>
            {initiative.organization && (
              <Link
                href={`/organizations/${initiative.organization.slug}`}
                className="text-lg font-semibold text-navy-900 hover:text-teal-700"
              >
                {initiative.organization.name}
              </Link>
            )}
            <dl className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-sm">
              <div className="flex items-center gap-2 text-slate-600">
                <MapPin className="h-4 w-4 text-teal-600" /> {initiative.district}
                {initiative.location_detail ? ` · ${initiative.location_detail}` : ""}
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Users className="h-4 w-4 text-teal-600" />
                {initiative.target_beneficiaries.toLocaleString("en-IN")} · {t.initiatives.targetBeneficiaries}
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Calendar className="h-4 w-4 text-teal-600" />
                {formatDate(initiative.start_date)} – {formatDate(initiative.end_date)}
              </div>
            </dl>
          </Card>
        </aside>
      </div>
    </div>
  );
}
