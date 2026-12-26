import { getDictionary } from "@/i18n";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { PageHeader, EmptyState, StatusBadge } from "@/components/common";
import { Card } from "@/components/ui/card";
import { VolunteerReviewForm } from "@/features/admin/admin-forms";
import { formatDate } from "@/lib/utils";

export default async function AdminVolunteersPage() {
  await requireAdmin();
  const { t } = await getDictionary();
  const applications = await getRepository().listVolunteerApplications();
  return (
    <div className="space-y-6">
      <PageHeader title={t.admin.volunteers} subtitle={t.admin.subtitle} />
      {applications.length === 0 ? (
        <EmptyState title={t.common.noResults} />
      ) : (
        <div className="space-y-4">
          {applications.map((v) => (
            <Card key={v.id} className="p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-navy-900">{v.full_name}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {v.email} · {v.phone} · {v.district} · {formatDate(v.created_at)}
                  </p>
                </div>
                <StatusBadge value={v.status} t={t} />
              </div>
              <p className="text-sm text-slate-700">{v.motivation}</p>
              <p className="text-xs text-slate-600">
                {t.volunteer.areas}: {v.areas_of_interest.join(", ")} · {t.volunteer.availability}: {v.availability}
              </p>
              <VolunteerReviewForm t={t} id={v.id} status={v.status} />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
