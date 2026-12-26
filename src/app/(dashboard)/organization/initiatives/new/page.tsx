import { getDictionary } from "@/i18n";
import { requireUser } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { PageHeader, EmptyState } from "@/components/common";
import { Card } from "@/components/ui/card";
import { InitiativeForm } from "@/features/initiatives/initiative-form";

export default async function NewInitiativePage() {
  const user = await requireUser("/organization/initiatives/new");
  const { t } = await getDictionary();
  const org = await getRepository().getOrganizationByOwner(user.id);
  if (!org || org.verification_status !== "verified") {
    return (
      <div className="space-y-6">
        <PageHeader title={t.initiatives.newTitle} />
        <EmptyState title={t.organizations.notVerifiedNotice} />
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <PageHeader title={t.initiatives.newTitle} subtitle={t.organizations.notVerifiedNotice} />
      <Card className="p-7">
        <InitiativeForm t={t} district={org.district} />
      </Card>
    </div>
  );
}
