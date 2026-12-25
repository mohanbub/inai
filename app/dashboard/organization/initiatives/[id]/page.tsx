import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ExternalLink, FileText } from "lucide-react";
import { uploadInitiativeDocumentAction } from "@/app/actions/organization";
import { StatusBadge } from "@/components/annai/status-badge";
import { DashboardHeading, Panel } from "@/components/dashboard/ui";
import { DocumentUploadForm } from "@/components/forms/document-upload-form";
import { InitiativeForm } from "@/components/forms/initiative-form";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { formatDate, getI18n, pick, type TranslationKey } from "@/lib/i18n";
import { listCategories } from "@/lib/queries";
import type { DocumentRow, Initiative } from "@/lib/types";

export const metadata: Metadata = { title: "Edit initiative" };

export default async function EditInitiativePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, user, profile, organization } = await requireUser(
    `/dashboard/organization/initiatives/${id}`,
  );
  const { t, locale } = await getI18n();

  if (!organization) redirect("/dashboard/organization");

  const { data } = await supabase
    .from("initiatives")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  const initiative = data as Initiative | null;
  if (
    !initiative ||
    initiative.created_by !== user.id ||
    initiative.organization_id !== organization.id
  ) {
    notFound();
  }

  const [categoriesResult, docsResult] = await Promise.all([
    listCategories(supabase),
    supabase
      .from("documents")
      .select("id, owner_id, initiative_id, storage_path, file_name, mime_type, file_size, kind, created_at")
      .eq("initiative_id", initiative.id)
      .order("created_at", { ascending: false }),
  ]);
  const categories = categoriesResult;
  const documents = (docsResult.data as DocumentRow[] | null) ?? [];

  const editable = initiative.status === "pending" || initiative.status === "rejected";

  return (
    <div className="space-y-6">
      <DashboardHeading
        title={pick(locale, initiative.title_en, initiative.title_ta)}
        lede={t("org.initiative.edit")}
      >
        <StatusBadge
          status={initiative.status}
          label={t(`status.${initiative.status}` as TranslationKey)}
        />
        {initiative.status === "published" || initiative.status === "completed" ? (
          <Button asChild variant="outline" className="h-9">
            <Link href={`/initiatives/${initiative.slug}`}>
              <ExternalLink aria-hidden="true" />
              {t("org.initiative.view")}
            </Link>
          </Button>
        ) : null}
      </DashboardHeading>

      {initiative.review_notes ? (
        <div className="rounded-lg bg-muted px-4 py-3">
          <p className="text-xs font-medium text-muted-foreground">
            {t("org.initiative.notes")}
          </p>
          <p className="mt-0.5 text-sm leading-relaxed text-foreground">
            {initiative.review_notes}
          </p>
        </div>
      ) : null}

      {editable && profile.role === "organization" ? (
        <Panel>
          <InitiativeForm
            mode="edit"
            initiativeId={initiative.id}
            categories={categories.map((category) => ({
              id: category.id,
              label: pick(locale, category.name_en, category.name_ta),
            }))}
            defaults={{
              title_en: initiative.title_en,
              title_ta: initiative.title_ta ?? "",
              summary_en: initiative.summary_en,
              summary_ta: initiative.summary_ta ?? "",
              description_en: initiative.description_en,
              description_ta: initiative.description_ta ?? "",
              category_id: initiative.category_id,
              location_city: initiative.location_city,
              location_district: initiative.location_district,
              goal_amount: String(initiative.goal_amount ?? "0"),
              beneficiaries_target: initiative.beneficiaries_target
                ? String(initiative.beneficiaries_target)
                : "",
            }}
          />
        </Panel>
      ) : (
        <Panel>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("org.initiative.editNote")}
          </p>
        </Panel>
      )}

      <Panel title={t("org.initiative.documents")} description={t("org.documents.hint")}>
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
          action={uploadInitiativeDocumentAction}
          hidden={{ initiative_id: initiative.id }}
          inputId={`initiative-document-${initiative.id}`}
          buttonLabel={t("org.initiative.uploadDoc")}
        />
      </Panel>
    </div>
  );
}
