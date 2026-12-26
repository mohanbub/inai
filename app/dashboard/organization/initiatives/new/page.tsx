import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardHeading, EmptyState, Panel } from "@/components/dashboard/ui";
import { InitiativeForm } from "@/components/forms/initiative-form";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getI18n, pick } from "@/lib/i18n";
import { listCategories } from "@/lib/queries";
import { canSubmitInitiative } from "@/lib/rbac";

export const metadata: Metadata = { title: "Submit initiative" };

export default async function NewInitiativePage() {
  const { supabase, profile, organization } = await requireUser(
    "/dashboard/organization/initiatives/new",
  );
  const { t, locale } = await getI18n();

  if (!organization) redirect("/dashboard/organization");

  if (!canSubmitInitiative(profile, organization)) {
    return (
      <div className="space-y-6">
        <DashboardHeading title={t("org.initiative.title")} lede={t("org.initiative.lede")} />
        <EmptyState
          title={t("org.initiative.needVerified")}
          body={t(`org.statusNote.${organization.status}` as Parameters<typeof t>[0])}
        >
          <Button asChild variant="outline" className="h-9">
            <Link href="/dashboard/organization">{t("dashboard.nav.organization")}</Link>
          </Button>
        </EmptyState>
      </div>
    );
  }

  const categories = await listCategories(supabase);

  return (
    <div className="space-y-6">
      <DashboardHeading title={t("org.initiative.title")} lede={t("org.initiative.lede")} />
      <Panel>
        <InitiativeForm
          mode="create"
          categories={categories.map((category) => ({
            id: category.id,
            label: pick(locale, category.name_en, category.name_ta),
          }))}
          defaults={{
            title_en: "",
            title_ta: "",
            summary_en: "",
            summary_ta: "",
            description_en: "",
            description_ta: "",
            category_id: "",
            location_city: organization.city,
            location_district: organization.district,
            goal_amount: "",
            beneficiaries_target: "",
          }}
        />
      </Panel>
    </div>
  );
}
