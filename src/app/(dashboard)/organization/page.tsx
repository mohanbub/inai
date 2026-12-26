import Link from "next/link";
import { BadgeCheck, Plus } from "lucide-react";
import { getDictionary } from "@/i18n";
import { requireUser } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { PageHeader, StatusBadge } from "@/components/common";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { OrganizationForm } from "@/features/organizations/organization-form";

export default async function OrganizationPortalPage() {
  const user = await requireUser("/organization");
  const { t } = await getDictionary();
  const org = await getRepository().getOrganizationByOwner(user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.organizations.portalTitle}
        subtitle={t.organizations.createTitle}
        action={
          org && (
            <Button asChild variant="primary">
              <Link href="/organization/initiatives/new"><Plus className="h-4 w-4" /> {t.initiatives.newTitle}</Link>
            </Button>
          )
        }
      />
      {org && (
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {org.verification_status === "verified" && <BadgeCheck className="h-5 w-5 text-emerald-600" />}
              <div>
                <p className="font-semibold text-navy-900">{org.name}</p>
                <p className="text-xs text-slate-500">{t.organizations.verifyStatus}</p>
              </div>
            </div>
            <StatusBadge value={org.verification_status} t={t} />
          </div>
          {org.verification_notes && (
            <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">{org.verification_notes}</p>
          )}
          {org.verification_status !== "verified" && (
            <Alert variant="warning" className="mt-4">{t.organizations.notVerifiedNotice}</Alert>
          )}
        </Card>
      )}
      <Card className="p-7">
        <OrganizationForm t={t} organization={org} />
      </Card>
    </div>
  );
}
