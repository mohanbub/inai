import type { Metadata } from "next";
import { DashboardHeading, Panel } from "@/components/dashboard/ui";
import { ProfileForm } from "@/components/forms/profile-form";
import { requireUser } from "@/lib/auth";
import { getI18n, type TranslationKey } from "@/lib/i18n";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const { user, profile } = await requireUser("/dashboard/profile");
  const { t } = await getI18n();

  return (
    <div className="space-y-6">
      <DashboardHeading title={t("profile.title")} lede={t("profile.lede")} />

      <Panel
        title={t("profile.email")}
        description={t("profile.roleNote")}
      >
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">{t("profile.email")}</dt>
            <dd className="mt-1 font-medium break-all text-foreground">{user.email}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t("profile.role")}</dt>
            <dd className="mt-1 inline-flex rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
              {t(`status.${profile.role}` as TranslationKey)}
            </dd>
          </div>
        </dl>
      </Panel>

      <Panel>
        <ProfileForm
          defaults={{
            full_name: profile.full_name ?? "",
            phone: profile.phone ?? "",
            city: profile.city ?? "",
          }}
        />
      </Panel>
    </div>
  );
}
