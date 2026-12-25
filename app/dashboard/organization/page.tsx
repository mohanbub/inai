import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { uploadOrgDocumentAction } from "@/app/actions/organization";
import { FlashBanner } from "@/components/annai/flash-banner";
import { StatusBadge } from "@/components/annai/status-badge";
import { DashboardHeading, EmptyState, Panel } from "@/components/dashboard/ui";
import { DocumentUploadForm } from "@/components/forms/document-upload-form";
import { OrganizationForm } from "@/components/forms/organization-form";
import { requireUser } from "@/lib/auth";
import { formatDate, getI18n, type TranslationKey } from "@/lib/i18n";
import type { DocumentRow } from "@/lib/types";

export const metadata: Metadata = { title: "Organisation profile" };

export default async function OrganizationPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const { supabase, user, profile, organization } = await requireUser(
    "/dashboard/organization",
  );
  const { t, locale } = await getI18n();
  const params = await searchParams;

  if (profile.role === "admin") {
    return (
      <div className="space-y-6">
        <DashboardHeading title={t("org.title")} lede={t("org.lede")} />
        <EmptyState title={t("common.notAuthorized")} />
      </div>
    );
  }

  if (!organization) {
    return (
      <div className="space-y-6">
        <DashboardHeading title={t("org.register.title")} lede={t("org.register.lede")} />
        <Panel>
          <OrganizationForm
            mode="register"
            defaults={{
              name: "",
              registration_number: "",
              description: "",
              website: "",
              contact_email: user.email ?? "",
              contact_phone: "",
              city: "Tiruvannamalai",
              district: "Tiruvannamalai",
            }}
          />
        </Panel>
      </div>
    );
  }

  const { data: docData } = await supabase
    .from("documents")
    .select("id, owner_id, organization_id, storage_path, file_name, mime_type, file_size, kind, created_at")
    .eq("organization_id", organization.id)
    .order("created_at", { ascending: false });
  const documents = (docData as DocumentRow[] | null) ?? [];

  const statusNote = t(
    `org.statusNote.${organization.status}` as TranslationKey,
  );

  return (
    <div className="space-y-6">
      <DashboardHeading title={t("org.title")} lede={t("org.lede")} />

      <FlashBanner
        status={params.status}
        error={params.error}
        successMessages={{ registered: t("org.register.success") }}
      />

      <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="font-heading text-xl font-bold text-primary">
              {organization.name}
            </h2>
            <p className="text-sm text-muted-foreground">
              {organization.city}, {organization.district}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge
              status={organization.status}
              label={t(`org.status.${organization.status}` as TranslationKey)}
            />
            {organization.verified_at ? (
              <span className="text-xs text-muted-foreground">
                {t("org.verifiedOn", {
                  date: formatDate(organization.verified_at, locale),
                })}
              </span>
            ) : null}
          </div>
        </div>
        <p className="mt-4 rounded-lg bg-muted px-4 py-3 text-sm leading-relaxed text-foreground/85">
          {statusNote}
        </p>
      </section>

      <Panel>
        <OrganizationForm
          mode="edit"
          defaults={{
            name: organization.name,
            registration_number: organization.registration_number ?? "",
            description: organization.description ?? "",
            website: organization.website ?? "",
            contact_email: organization.contact_email,
            contact_phone: organization.contact_phone,
            city: organization.city,
            district: organization.district,
          }}
        />
      </Panel>

      <Panel
        title={t("org.documents.title")}
        description={t("org.documents.hint")}
      >
        {documents.length === 0 ? (
          <p className="mb-5 rounded-lg border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
            {t("org.documents.none")}
          </p>
        ) : (
          <ul className="mb-5 divide-y divide-border rounded-lg border border-border">
            {documents.map((doc) => (
              <li key={doc.id} className="flex items-center gap-3 px-4 py-3">
                <FileText className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                  {doc.file_name}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {Math.max(1, Math.round(doc.file_size / 1024))} KB ·{" "}
                  {formatDate(doc.created_at, locale)}
                </span>
              </li>
            ))}
          </ul>
        )}

        <DocumentUploadForm
          action={uploadOrgDocumentAction}
          hidden={{ organization_id: organization.id }}
          inputId="org-document"
          buttonLabel={t("org.documents.upload")}
        />
      </Panel>
    </div>
  );
}
