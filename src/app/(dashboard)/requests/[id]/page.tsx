import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Calendar } from "lucide-react";
import { getDictionary } from "@/i18n";
import { requireUser } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { StatusBadge, categoryLabel } from "@/components/common";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export default async function RequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/requests/${id}`);
  const { t } = await getDictionary();
  const request = await getRepository().getRequest(id);
  if (!request) notFound();
  const isOwner = request.requester_id === user.id;
  const isAdmin = user.role === "admin";

  return (
    <div className="space-y-6">
      <Link href={isAdmin ? "/admin/requests" : "/requests"} className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline">
        <ArrowLeft className="h-4 w-4" /> {t.requests.title}
      </Link>
      <Card className="p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 ring-1 ring-inset ring-teal-200">
              {categoryLabel(request.category, t)}
            </span>
            <StatusBadge value={request.urgency} t={t} />
            <StatusBadge value={request.status} t={t} />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-navy-900">{request.title}</h1>
        <p className="whitespace-pre-line leading-relaxed text-slate-700">{request.description}</p>
        <div className="flex flex-wrap gap-5 border-t border-slate-100 pt-4 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-teal-600" /> {request.district}{isOwner || isAdmin ? (request.location_detail ? ` · ${request.location_detail}` : "") : ""}</span>
          <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4 text-teal-600" /> {formatDate(request.created_at)}</span>
        </div>
        {request.admin_notes && (
          <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
            <p className="font-semibold text-navy-900">{t.requests.adminNotes}</p>
            <p className="mt-1">{request.admin_notes}</p>
          </div>
        )}
      </Card>
    </div>
  );
}
