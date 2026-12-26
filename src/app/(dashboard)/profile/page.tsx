import { getDictionary } from "@/i18n";
import { requireUser } from "@/lib/auth/guards";
import { PageHeader } from "@/components/common";
import { Card } from "@/components/ui/card";
import { ProfileForm } from "@/features/auth/profile-form";
import { formatDate } from "@/lib/utils";

export default async function ProfilePage() {
  const user = await requireUser("/profile");
  const { t } = await getDictionary();
  return (
    <div className="space-y-6">
      <PageHeader title={t.dashboard.profile} subtitle={user.email} />
      <Card className="p-7">
        <ProfileForm t={t} profile={user} />
      </Card>
      <p className="text-xs text-slate-500">
        {t.common.created}: {formatDate(user.created_at)}
      </p>
    </div>
  );
}
