import Link from "next/link";
import { getDictionary } from "@/i18n";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { PageHeader, EmptyState, StatusBadge } from "@/components/common";
import { Card } from "@/components/ui/card";
import { OrganizationVerificationForm } from "@/features/admin/admin-forms";
import { formatDate } from "@/lib/utils";

export default async function AdminOrganizationsPage() {
  await requireAdmin();
  const { t } = await getDictionary();
  const orgs = await getRepository().listAllOrganizations();
  return (
    <div className="space-y-6">
      <PageHeader title={t.admin.organizations} subtitle={t.admin.subtitle} />
      {orgs.length === 0 ? (
        <EmptyState title={t.common.noResults} />
      ) : (
        <div className="space-y-4">
          {orgs.map((org) => (
            <Card key={org.id} className="p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-navy-900">
                    {org.verification_status === "verified" ? (
                      <Link href={`/organizations/${org.slug}`} className="hover:text-teal-700">{org.name}</Link>
                    ) : org.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {org.district} · {org.contact_email} · {formatDate(org.created_at)}
                  </p>
                </div>
                <StatusBadge value={org.verification_status} t={t} />
              </div>
              <p className="text-sm text-slate-700">{org.description}</p>
              <p className="text-xs text-slate-500">
                {t.organizations.registrationNumber}: {org.registration_number ?? "—"}
              </p>
              <OrganizationVerificationForm
                t={t}
                id={org.id}
                status={org.verification_status}
                notes={org.verification_notes}
              />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
