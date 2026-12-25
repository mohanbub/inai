import type { Metadata } from "next";
import { updateRequestStatusForm } from "@/app/actions/admin";
import { FlashBanner } from "@/components/annai/flash-banner";
import { StatusBadge } from "@/components/annai/status-badge";
import { SubmitButton } from "@/components/annai/submit-button";
import { DashboardHeading, EmptyState } from "@/components/dashboard/ui";
import { Textarea } from "@/components/ui/textarea";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatINR, getI18n, pick, type TranslationKey } from "@/lib/i18n";
import type { Category, SupportRequest } from "@/lib/types";

export const metadata: Metadata = { title: "Support requests" };

const STATUSES: SupportRequest["status"][] = [
  "submitted",
  "under_review",
  "info_requested",
  "approved",
  "rejected",
  "fulfilled",
  "closed",
];

const selectClass =
  "h-9 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export default async function AdminRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { t, locale } = await getI18n();
  const params = await searchParams;

  const [{ data: requestData }, { data: categoryData }] = await Promise.all([
    supabase
      .from("support_requests")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("categories").select("id, name_en, name_ta"),
  ]);

  const requests = (requestData as SupportRequest[] | null) ?? [];
  const categories = new Map(
    ((categoryData as Pick<Category, "id" | "name_en" | "name_ta">[] | null) ?? []).map((c) => [
      c.id,
      pick(locale, c.name_en, c.name_ta),
    ]),
  );

  return (
    <div className="space-y-6">
      <DashboardHeading title={t("admin.requests.title")} lede={t("admin.requests.lede")} />

      <FlashBanner
        status={params.status}
        error={params.error}
        successMessages={{ updated: t("admin.requests.updated") }}
      />

      {requests.length === 0 ? (
        <EmptyState title={t("admin.requests.empty")} />
      ) : (
        <ul className="space-y-4">
          {requests.map((request) => (
            <li key={request.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-base font-semibold text-primary">
                      {request.title}
                    </h2>
                    <StatusBadge
                      status={request.status}
                      label={t(`status.${request.status}` as TranslationKey)}
                    />
                  </div>
                  <p className="font-mono text-xs text-muted-foreground">
                    {request.reference_code}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("admin.requests.requester")}: {request.requester_name} ·{" "}
                    {t("admin.requests.contact")}: {request.contact_phone} ·{" "}
                    {request.contact_email}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {categories.get(request.category_id) ?? ""} · {request.location_city},{" "}
                    {request.location_district}
                    {request.amount_requested
                      ? ` · ${formatINR(request.amount_requested)}`
                      : ""}
                  </p>
                </div>
                <p className="shrink-0 text-xs text-muted-foreground">
                  {formatDate(request.created_at, locale)}
                </p>
              </div>

              <p className="mt-3 rounded-lg bg-muted px-4 py-3 text-sm leading-relaxed whitespace-pre-line text-foreground/85">
                {request.description}
              </p>

              <form action={updateRequestStatusForm} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={request.id} />
                <div className="grid gap-3 sm:grid-cols-[220px_1fr]">
                  <div className="space-y-1.5">
                    <label
                      htmlFor={`status-${request.id}`}
                      className="text-xs font-medium text-muted-foreground"
                    >
                      {t("admin.requests.status")}
                    </label>
                    <select
                      id={`status-${request.id}`}
                      name="status"
                      defaultValue={request.status}
                      className={`${selectClass} w-full`}
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {t(`status.${status}` as TranslationKey)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor={`rnotes-${request.id}`}
                      className="text-xs font-medium text-muted-foreground"
                    >
                      {t("admin.requests.notes")}
                    </label>
                    <Textarea
                      id={`rnotes-${request.id}`}
                      name="notes"
                      rows={2}
                      defaultValue={request.review_notes ?? ""}
                    />
                  </div>
                </div>
                <SubmitButton variant="outline" className="h-9">
                  {t("admin.requests.update")}
                </SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
