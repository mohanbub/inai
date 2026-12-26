import Link from "next/link";
import { Plus } from "lucide-react";
import { getDictionary } from "@/i18n";
import { requireUser } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { PageHeader, EmptyState, StatusBadge, categoryLabel } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export default async function RequestsPage() {
  const user = await requireUser("/requests");
  const { t } = await getDictionary();
  const requests = await getRepository().listRequestsForUser(user.id);
  return (
    <div className="space-y-6">
      <PageHeader
        title={t.requests.myTitle}
        subtitle={t.requests.newSubtitle}
        action={<Button asChild variant="primary"><Link href="/requests/new"><Plus className="h-4 w-4" /> {t.requests.newTitle}</Link></Button>}
      />
      {requests.length === 0 ? (
        <EmptyState title={t.requests.empty} hint={t.requests.newSubtitle} />
      ) : (
        <div className="space-y-4">
          {requests.map((request) => (
            <Card key={request.id} className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <Link href={`/requests/${request.id}`} className="text-lg font-semibold text-navy-900 hover:text-teal-700">
                    {request.title}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {categoryLabel(request.category, t)} · {request.district} · {formatDate(request.created_at)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <StatusBadge value={request.urgency} t={t} />
                  <StatusBadge value={request.status} t={t} />
                </div>
              </div>
              <p className="mt-3 line-clamp-2 text-sm text-slate-600">{request.description}</p>
              {request.admin_notes && (
                <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
                  <span className="font-semibold">{t.requests.adminNotes}:</span> {request.admin_notes}
                </p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
