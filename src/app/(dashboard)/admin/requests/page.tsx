import Link from "next/link";
import { getDictionary } from "@/i18n";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { PageHeader, EmptyState, StatusBadge, categoryLabel } from "@/components/common";
import { Card } from "@/components/ui/card";
import { RequestReviewForm } from "@/features/admin/admin-forms";
import { formatDate } from "@/lib/utils";

export default async function AdminRequestsPage() {
  await requireAdmin();
  const { t } = await getDictionary();
  const requests = await getRepository().listAllRequests();
  return (
    <div className="space-y-6">
      <PageHeader title={t.admin.requests} subtitle={t.admin.subtitle} />
      {requests.length === 0 ? (
        <EmptyState title={t.common.noResults} />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <Card key={r.id} className="p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/requests/${r.id}`} className="text-lg font-semibold text-navy-900 hover:text-teal-700">
                    {r.title}
                  </Link>
                  <p className="mt-1 text-xs text-slate-500">
                    {categoryLabel(r.category, t)} · {r.district} · {r.privacy_level} · {formatDate(r.created_at)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <StatusBadge value={r.urgency} t={t} />
                  <StatusBadge value={r.status} t={t} />
                </div>
              </div>
              <p className="text-sm text-slate-700">{r.description}</p>
              {r.location_detail && <p className="text-xs text-slate-500">{t.requests.locationField}: {r.location_detail}</p>}
              <RequestReviewForm
                t={t}
                id={r.id}
                status={r.status}
                notes={r.admin_notes}
                assignedVolunteerId={r.assigned_volunteer_id}
              />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
