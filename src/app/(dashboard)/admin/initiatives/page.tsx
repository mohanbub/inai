import Link from "next/link";
import { getDictionary } from "@/i18n";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { PageHeader, EmptyState, StatusBadge, categoryLabel } from "@/components/common";
import { Card } from "@/components/ui/card";
import { InitiativeReviewForm } from "@/features/admin/admin-forms";
import { formatDate } from "@/lib/utils";

export default async function AdminInitiativesPage() {
  await requireAdmin();
  const { t } = await getDictionary();
  const initiatives = await getRepository().listAllInitiatives();
  return (
    <div className="space-y-6">
      <PageHeader title={t.admin.initiatives} subtitle={t.admin.subtitle} />
      {initiatives.length === 0 ? (
        <EmptyState title={t.common.noResults} />
      ) : (
        <div className="space-y-4">
          {initiatives.map((item) => (
            <Card key={item.id} className="p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/initiatives/${item.id}`} className="text-lg font-semibold text-navy-900 hover:text-teal-700">
                    {item.title}
                  </Link>
                  <p className="mt-1 text-xs text-slate-500">
                    {item.organization?.name ?? "—"} · {categoryLabel(item.category, t)} · {item.district} · {formatDate(item.created_at)}
                  </p>
                </div>
                <StatusBadge value={item.status} t={t} />
              </div>
              <p className="text-sm text-slate-700">{item.summary}</p>
              <InitiativeReviewForm
                t={t}
                id={item.id}
                status={item.status}
                notes={item.admin_notes}
              />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
