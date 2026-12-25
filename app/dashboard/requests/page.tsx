import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { FormAlert } from "@/components/annai/form-alert";
import { StatusBadge } from "@/components/annai/status-badge";
import { DashboardHeading, EmptyState } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { formatDate, formatINR, getI18n, pick, type TranslationKey } from "@/lib/i18n";
import type { Category, SupportRequest } from "@/lib/types";

export const metadata: Metadata = { title: "My requests" };

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>;
}) {
  const { supabase, user } = await requireUser("/dashboard/requests");
  const { t, locale } = await getI18n();
  const params = await searchParams;
  const submitted =
    typeof params.submitted === "string" && /^ANN-SR-[A-Z0-9]{4,14}$/.test(params.submitted)
      ? params.submitted
      : "";

  const [{ data: requestData }, { data: categoryData }] = await Promise.all([
    supabase
      .from("support_requests")
      .select(
        "id, reference_code, user_id, requester_name, contact_phone, contact_email, location_city, location_district, category_id, title, description, amount_requested, status, consent, review_notes, reviewed_by, reviewed_at, created_at",
      )
      .eq("user_id", user.id)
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
      <DashboardHeading title={t("requests.title")} lede={t("requests.lede")}>
        <Button asChild className="h-9">
          <Link href="/request-support">
            <Plus aria-hidden="true" />
            {t("requests.new")}
          </Link>
        </Button>
      </DashboardHeading>

      {submitted ? (
        <FormAlert
          state={{
            ok: true,
            success: t("request.success.body", { code: submitted }),
          }}
        />
      ) : null}

      {requests.length === 0 ? (
        <EmptyState title={t("requests.empty")}>
          <Button asChild className="h-9">
            <Link href="/request-support">{t("requests.new")}</Link>
          </Button>
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {requests.map((request) => (
            <li
              key={request.id}
              className="rounded-xl border border-border bg-card p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1.5">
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
                    {t("requests.reference")}: {request.reference_code}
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
                  {t("requests.submitted")}: {formatDate(request.created_at, locale)}
                </p>
              </div>

              <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-foreground/80">
                {request.description}
              </p>

              {request.review_notes ? (
                <div className="mt-3 rounded-lg bg-muted px-3.5 py-2.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("requests.notes")}
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-foreground">
                    {request.review_notes}
                  </p>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
