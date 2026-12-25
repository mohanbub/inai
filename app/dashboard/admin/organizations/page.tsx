import type { Metadata } from "next";
import { decideOrganizationForm } from "@/app/actions/admin";
import { FlashBanner } from "@/components/annai/flash-banner";
import { StatusBadge } from "@/components/annai/status-badge";
import { SubmitButton } from "@/components/annai/submit-button";
import { DashboardHeading, EmptyState } from "@/components/dashboard/ui";
import { requireAdmin } from "@/lib/auth";
import { formatDate, getI18n, type TranslationKey } from "@/lib/i18n";
import type { Organization } from "@/lib/types";

export const metadata: Metadata = { title: "Organisation verification" };

export default async function AdminOrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { t, locale } = await getI18n();
  const params = await searchParams;

  const { data } = await supabase
    .from("organizations")
    .select(
      "id, owner_id, name, registration_number, description, website, contact_email, contact_phone, city, district, logo_url, status, verified_at, is_demo, created_at",
    )
    .order("created_at", { ascending: false });

  const organizations = (data as Organization[] | null) ?? [];

  const ownerIds = [...new Set(organizations.map((org) => org.owner_id))];
  const { data: ownerData } = ownerIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", ownerIds)
    : { data: [] };
  const owners = new Map(
    ((ownerData as { id: string; full_name: string }[] | null) ?? []).map((p) => [
      p.id,
      p.full_name,
    ]),
  );

  return (
    <div className="space-y-6">
      <DashboardHeading title={t("admin.orgs.title")} lede={t("admin.orgs.lede")} />

      <FlashBanner
        status={params.status}
        error={params.error}
        successMessages={{
          verified: t("admin.orgs.updated"),
          suspended: t("admin.orgs.updated"),
        }}
      />

      {organizations.length === 0 ? (
        <EmptyState title={t("admin.orgs.empty")} />
      ) : (
        <ul className="space-y-4">
          {organizations.map((org) => (
            <li key={org.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-base font-semibold text-primary">
                      {org.name}
                    </h2>
                    <StatusBadge
                      status={org.status}
                      label={t(`org.status.${org.status}` as TranslationKey)}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {org.city}, {org.district} · {org.contact_email} · {org.contact_phone}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {owners.get(org.owner_id) || org.owner_id.slice(0, 8)} ·{" "}
                    {formatDate(org.created_at, locale)}
                    {org.registration_number ? ` · ${org.registration_number}` : ""}
                  </p>
                  {org.description ? (
                    <p className="line-clamp-3 max-w-2xl text-sm leading-relaxed text-foreground/80">
                      {org.description}
                    </p>
                  ) : null}
                </div>

                <form action={decideOrganizationForm} className="flex shrink-0 flex-wrap gap-2">
                  <input type="hidden" name="id" value={org.id} />
                  {org.status !== "verified" ? (
                    <SubmitButton
                      name="decision"
                      value="verify"
                      className="h-9 bg-secondary text-secondary-foreground hover:bg-secondary/85"
                    >
                      {t("admin.orgs.verify")}
                    </SubmitButton>
                  ) : null}
                  {org.status === "verified" ? (
                    <SubmitButton name="decision" value="suspend" variant="destructive" className="h-9">
                      {t("admin.orgs.suspend")}
                    </SubmitButton>
                  ) : null}
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
