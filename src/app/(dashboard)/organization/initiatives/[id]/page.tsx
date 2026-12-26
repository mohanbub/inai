import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getDictionary } from "@/i18n";
import { requireUser } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { StatusBadge, categoryLabel, EmptyState } from "@/components/common";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { UpdateForm } from "@/features/initiatives/update-form";
import { formatDate } from "@/lib/utils";

export default async function ManageInitiativePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser(`/organization/initiatives/${id}`);
  const { t } = await getDictionary();
  const repo = getRepository();
  const initiative = await repo.getInitiative(id);
  if (!initiative) notFound();
  const org = await repo.getOrganizationByOwner(user.id);
  if (org && initiative.organization_id !== org.id && user.role !== "admin") notFound();
  const updates = await repo.listUpdates(id);

  return (
    <div className="space-y-6">
      <Link href="/organization/initiatives" className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline">
        <ArrowLeft className="h-4 w-4" /> {t.organizations.manageInitiatives}
      </Link>
      <Card className="p-7 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="teal">{categoryLabel(initiative.category, t)}</Badge>
          <StatusBadge value={initiative.status} t={t} />
        </div>
        <h1 className="text-2xl font-bold text-navy-900">{initiative.title}</h1>
        <p className="text-sm text-slate-700">{initiative.summary}</p>
        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">{initiative.description}</p>
        {initiative.admin_notes && (
          <p className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">
            <span className="font-semibold">{t.requests.adminNotes}:</span> {initiative.admin_notes}
          </p>
        )}
        <p className="text-xs text-slate-500">{formatDate(initiative.created_at)}</p>
      </Card>

      <Card className="p-7 space-y-4">
        <h2 className="text-lg font-semibold text-navy-900">{t.initiatives.addUpdate}</h2>
        {initiative.status === "approved" || initiative.status === "completed" ? (
          <UpdateForm t={t} initiativeId={initiative.id} />
        ) : (
          <p className="text-sm text-slate-600">{t.organizations.notVerifiedNotice}</p>
        )}
      </Card>

      <Card className="p-7 space-y-4">
        <h2 className="text-lg font-semibold text-navy-900">{t.initiatives.progressReports}</h2>
        {updates.length === 0 ? (
          <EmptyState title={t.initiatives.noReports} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {updates.map((u) => (
              <li key={u.id} className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-navy-900">{u.title}</p>
                  <div className="flex gap-2">
                    <StatusBadge value={u.verification_status} t={t} />
                    <Badge variant="teal">{u.progress_percent}%</Badge>
                  </div>
                </div>
                <p className="mt-1 text-sm text-slate-600">{u.body}</p>
                <p className="mt-1 text-xs text-slate-500">{formatDate(u.created_at)}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
