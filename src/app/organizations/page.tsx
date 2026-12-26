import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, MapPin } from "lucide-react";
import { getDictionary } from "@/i18n";
import { getRepository } from "@/lib/data";
import { PageHeader, EmptyState } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Organizations" };
export const dynamic = "force-dynamic";

export default async function OrganizationsPage() {
  const { t } = await getDictionary();
  const orgs = await getRepository().listVerifiedOrganizations();
  return (
    <div className="container-page py-14">
      <PageHeader
        eyebrow="Community partners"
        title={t.organizations.title}
        subtitle={t.organizations.subtitle}
        action={<Button asChild variant="primary"><Link href="/register?role=organization">{t.organizations.portalTitle}</Link></Button>}
      />
      {orgs.length === 0 ? (
        <EmptyState title={t.common.noResults} />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {orgs.map((org) => (
            <Card key={org.id} className="flex flex-col">
              <CardHeader className="space-y-3">
                <Badge variant="emerald" className="w-fit gap-1">
                  <BadgeCheck className="h-3.5 w-3.5" /> {t.organizations.verified}
                </Badge>
                <CardTitle>
                  <Link href={`/organizations/${org.slug}`} className="hover:text-teal-700">
                    {org.name}
                  </Link>
                </CardTitle>
                <p className="line-clamp-4 text-sm text-slate-600">{org.description}</p>
              </CardHeader>
              <CardContent className="mt-auto space-y-3 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap gap-1.5">
                  {org.focus_areas.map((area) => <Badge key={area}>{area.replace("_", " ")}</Badge>)}
                </div>
                <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5" /> {org.district}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
