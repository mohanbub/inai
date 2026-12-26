import { getDictionary } from "@/i18n";
import { requireUser } from "@/lib/auth/guards";
import { PageHeader } from "@/components/common";
import { Card } from "@/components/ui/card";
import { RequestForm } from "@/features/requests/request-form";

export default async function NewRequestPage() {
  const user = await requireUser("/requests/new");
  const { t } = await getDictionary();
  return (
    <div className="space-y-6">
      <PageHeader title={t.requests.newTitle} subtitle={t.requests.newSubtitle} />
      <Card className="p-7">
        <RequestForm t={t} district={user.district} />
      </Card>
    </div>
  );
}
