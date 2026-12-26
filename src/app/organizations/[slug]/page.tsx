import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck, Globe, Mail, MapPin, Phone } from "lucide-react";
import { getDictionary } from "@/i18n";
import { getRepository } from "@/lib/data";
import { EmptyState, StatusBadge, categoryLabel } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const org = await getRepository().getOrganizationBySlug(slug);
  return { title: org?.name ?? "Organization" };
}

export default async function OrganizationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { t } = await getDictionary();
  const repo = getRepository();
  const org = await repo.getOrganizationBySlug(slug);
  if (!org || org.verification_status !== "verified") notFound();
  const initiatives = await repo.listPublicInitiatives();
  const own = initiatives.filter((i) => i.organization_id === org.id);

  return (
    <div className="container-page py-14">
      <Link href="/organizations" className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline">
        <ArrowLeft className="h-4 w-4" /> {t.organizations.title}
      </Link>
      <div className="grid gap-10 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <div className="space-y-4">
            <Badge variant="emerald" className="gap-1 w-fit">
              <BadgeCheck className="h-3.5 w-3.5" /> {t.organizations.verified}
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">{org.name}</h1>
            <p className="whitespace-pre-line text-base leading-relaxed text-slate-700">{org.description}</p>
          </div>
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-navy-900">{t.initiatives.title}</h2>
            {own.length === 0 ? (
              <EmptyState title={t.common.noResults} />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {own.map((item) => (
                  <Card key={item.id}>
                    <CardHeader className="space-y-2 pb-3">
                      <div className="flex gap-2">
                        <Badge variant="teal">{categoryLabel(item.category, t)}</Badge>
                        <StatusBadge value={item.status} t={t} />
                      </div>
                      <CardTitle className="text-base">
                        <Link href={`/initiatives/${item.id}`} className="hover:text-teal-700">{item.title}</Link>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm text-slate-600">{item.summary}</CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
        <aside>
          <Card className="p-6 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-teal-700">Contact</h3>
            <ul className="space-y-3 text-sm text-slate-700">
              <li className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 text-teal-600" /> {org.address ?? org.district}</li>
              <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-teal-600" /> {org.contact_email}</li>
              {org.contact_phone && <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-teal-600" /> {org.contact_phone}</li>}
              {org.website && <li className="flex items-center gap-2"><Globe className="h-4 w-4 text-teal-600" /> {org.website}</li>}
            </ul>
            {org.verified_at && (
              <p className="border-t border-slate-100 pt-4 text-xs text-slate-500">
                {t.organizations.verified} · {formatDate(org.verified_at)}
              </p>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
