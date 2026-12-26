import { getDictionary } from "@/i18n";
import { requireUser } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { PageHeader, StatusBadge } from "@/components/common";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { VolunteerForm } from "@/features/volunteer/volunteer-form";

export default async function VolunteerApplyPage() {
  const user = await requireUser("/volunteer/apply");
  const { t } = await getDictionary();
  const existing = await getRepository().getVolunteerApplication(user.id);
  return (
    <div className="space-y-6">
      <PageHeader title={t.volunteer.applyTitle} subtitle={t.volunteer.subtitle} />
      {existing && (
        <Alert variant="info">
          {t.dashboard.myVolunteer}: <StatusBadge value={existing.status} t={t} />
        </Alert>
      )}
      <Card className="p-7">
        <VolunteerForm
          t={t}
          user={{ full_name: user.full_name, email: user.email, district: user.district }}
        />
      </Card>
    </div>
  );
}
