import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Search, Users } from "lucide-react";
import { getDictionary } from "@/i18n";
import { getRepository } from "@/lib/data";
import { PageHeader, EmptyState, StatusBadge, categoryLabel } from "@/components/common";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/field";
import { INITIATIVE_CATEGORIES } from "@/types/domain";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Initiatives" };
export const dynamic = "force-dynamic";

export default async function InitiativesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; district?: string; q?: string }>;
}) {
  const { t } = await getDictionary();
  const filters = await searchParams;
  const repo = getRepository();
  const [initiatives, districts] = await Promise.all([
    repo.listPublicInitiatives(filters),
    repo.listVerifiedOrganizations().then((orgs) => [...new Set(orgs.map((o) => o.district))]),
  ]);

  return (
    <div className="container-page py-14">
      <PageHeader eyebrow="Discover" title={t.initiatives.title} subtitle={t.initiatives.subtitle} />

      <form method="GET" className="mb-8 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1 sm:col-span-2 lg:col-span-2">
          <Label htmlFor="q">{t.common.search}</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input id="q" name="q" defaultValue={filters.q ?? ""} placeholder="Search initiatives…" className="pl-9" />
          </div>
        </div>
        <div className="space-y-1">
          <Label htmlFor="category">{t.common.category}</Label>
          <Select id="category" name="category" defaultValue={filters.category ?? ""}>
            <option value="">{t.common.all}</option>
            {INITIATIVE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{categoryLabel(c, t)}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="district">{t.common.district}</Label>
          <Select id="district" name="district" defaultValue={filters.district ?? ""}>
            <option value="">{t.common.all}</option>
            {districts.map((d) => <option key={d} value={d}>{d}</option>)}
          </Select>
        </div>
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
          <Button type="submit" variant="primary" size="sm">{t.common.filter}</Button>
          <Button asChild variant="ghost" size="sm"><Link href="/initiatives">{t.common.all}</Link></Button>
        </div>
      </form>

      {initiatives.length === 0 ? (
        <EmptyState title={t.common.noResults} />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {initiatives.map((item) => (
            <Card key={item.id} className="flex flex-col overflow-hidden transition-shadow hover:shadow-md">
              <div className="h-1.5 bg-gradient-to-r from-teal-500 to-emerald-500" />
              <CardHeader className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="teal">{categoryLabel(item.category, t)}</Badge>
                  <StatusBadge value={item.status} t={t} />
                </div>
                <CardTitle className="leading-snug">
                  <Link href={`/initiatives/${item.id}`} className="hover:text-teal-700">
                    {item.title}
                  </Link>
                </CardTitle>
                <p className="text-sm text-slate-600">{item.summary}</p>
              </CardHeader>
              <CardContent className="mt-auto space-y-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
                <p className="font-semibold text-navy-900">{t.initiatives.by} {item.organization?.name ?? "INAI"}</p>
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {item.district}</span>
                  <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {item.target_beneficiaries.toLocaleString("en-IN")}</span>
                  <span className="ml-auto">{formatDate(item.created_at)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
