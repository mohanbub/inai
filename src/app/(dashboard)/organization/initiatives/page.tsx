import Link from "next/link";
import { Plus } from "lucide-react";
import { getDictionary } from "@/i18n";
import { requireUser } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { PageHeader, EmptyState, StatusBadge, categoryLabel } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export default async function OrganizationInitiativesPage() {
  const user = await requireUser("/organization/initiatives");
  const { t } = await getDictionary();
  const repo = getRepository();
  const org = await repo.getOrganizationByOwner(user.id);
  if (!org) {
    return (
      <div className="space-y-6">
        <PageHeader title={t.organizations.manageInitiatives} />
        <EmptyState title={t.organizations.createTitle} hint={t.organizations.notVerifiedNotice} />
        <Button asChild variant="primary"><Link href="/organization">{t.organizations.portalTitle}</Link></Button>
      </div>
    );
  }
  const initiatives = await repo.listInitiativesByOrganization(org.id);
  return (
    <div className="space-y-6">
      <PageHeader
        title={t.organizations.manageInitiatives}
        subtitle={org.name}
        action={<Button asChild variant="primary"><Link href="/organization/initiatives/new"><Plus className="h-4 w-4" /> {t.initiatives.newTitle}</Link></Button>}
      />
      {initiatives.length === 0 ? (
        <EmptyState title={t.common.noResults} />
      ) : (
        <div className="space-y-4">
          {initiatives.map((item) => (
            <Card key={item.id} className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/organization/initiatives/${item.id}`} className="text-lg font-semibold text-navy-900 hover:text-teal-700">
                    {item.title}
                  </Link>
                  <p className="mt-1 text-xs text-slate-500">
                    {categoryLabel(item.category, t)} · {formatDate(item.created_at)}
                  </p>
                </div>
                <StatusBadge value={item.status} t={t} />
              </div>
              <p className="mt-3 text-sm text-slate-600">{item.summary}</p>
              {item.admin_notes && (
                <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  <span className="font-semibold">{t.requests.adminNotes}:</span> {item.admin_notes}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
