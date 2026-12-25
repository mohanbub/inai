import type { Metadata } from "next";
import { TriangleAlert } from "lucide-react";
import {
  markDonationFailedForm,
  verifyDonationForm,
} from "@/app/actions/admin";
import { FlashBanner } from "@/components/annai/flash-banner";
import { StatusBadge } from "@/components/annai/status-badge";
import { SubmitButton } from "@/components/annai/submit-button";
import { DashboardHeading, EmptyState } from "@/components/dashboard/ui";
import { Input } from "@/components/ui/input";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatINR, getI18n, pick, type TranslationKey } from "@/lib/i18n";

export const metadata: Metadata = { title: "Donation records" };

type DonationRow = {
  id: string;
  reference_code: string;
  donor_id: string | null;
  donor_name: string;
  donor_email: string;
  donor_type: string;
  amount: string | number;
  currency: string;
  status: string;
  payment_gateway: string;
  gateway_payment_id: string | null;
  is_demo: boolean;
  verified_at: string | null;
  notes: string | null;
  created_at: string;
  initiatives:
    | { title_en: string; title_ta: string }
    | { title_en: string; title_ta: string }[]
    | null;
};

type LedgerRow = {
  id: string;
  donation_id: string;
  entry_type: string;
  amount: string | number;
  direction: string;
  description: string;
  recorded_at: string;
};

export default async function AdminDonationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { t, locale } = await getI18n();
  const params = await searchParams;

  const { data } = await supabase
    .from("donations")
    .select(
      "id, reference_code, donor_id, donor_name, donor_email, donor_type, amount, currency, status, payment_gateway, gateway_payment_id, is_demo, verified_at, notes, created_at, initiatives(title_en, title_ta)",
    )
    .order("created_at", { ascending: false });

  const donations = (data as DonationRow[] | null) ?? [];

  const { data: ledgerData } = donations.length
    ? await supabase
        .from("donation_records")
        .select("id, donation_id, entry_type, amount, direction, description, recorded_at")
        .in("donation_id", donations.slice(0, 100).map((d) => d.id))
        .order("recorded_at", { ascending: false })
    : { data: [] };
  const ledger = (ledgerData as LedgerRow[] | null) ?? [];

  return (
    <div className="space-y-6">
      <DashboardHeading title={t("admin.donations.title")} lede={t("admin.donations.lede")} />

      <p className="flex max-w-3xl gap-2.5 rounded-lg border border-accent/60 bg-accent/15 px-4 py-3 text-sm leading-relaxed text-foreground">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        {t("admin.donations.warning")}
      </p>

      <FlashBanner
        status={params.status}
        error={params.error}
        successMessages={{
          verified: t("admin.donations.verified"),
          failed: t("admin.donations.failed"),
        }}
      />

      {donations.length === 0 ? (
        <EmptyState title={t("admin.donations.empty")} />
      ) : (
        <ul className="space-y-4">
          {donations.map((donation) => {
            const initiative = Array.isArray(donation.initiatives)
              ? donation.initiatives[0]
              : donation.initiatives;
            const entries = ledger.filter((entry) => entry.donation_id === donation.id);
            const canVerify = donation.status === "pledged" || donation.status === "pending";

            return (
              <li key={donation.id} className="rounded-xl border border-border bg-card p-5">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-base font-semibold text-primary tabular-nums">
                        {formatINR(donation.amount)}
                      </h2>
                      <StatusBadge
                        status={donation.status}
                        label={t(`status.${donation.status}` as TranslationKey)}
                      />
                      {donation.is_demo ? (
                        <span className="rounded-full bg-accent/25 px-2 py-0.5 text-xs font-medium text-foreground">
                          {t("common.demo")}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {t("admin.donations.donor")}: {donation.donor_name} ({donation.donor_email})
                      {" · "}
                      {initiative ? pick(locale, initiative.title_en, initiative.title_ta) : "—"}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {donation.reference_code}
                      {donation.gateway_payment_id
                        ? ` · ${donation.payment_gateway} · ${donation.gateway_payment_id}`
                        : ""}
                      {" · "}
                      {formatDate(donation.created_at, locale)}
                    </p>
                    {donation.notes ? (
                      <p className="max-w-2xl text-sm leading-relaxed whitespace-pre-line text-foreground/80">
                        {donation.notes}
                      </p>
                    ) : null}
                  </div>
                </div>

                {entries.length > 0 ? (
                  <div className="mt-3 rounded-lg bg-muted px-4 py-3">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("admin.donations.records")}
                    </p>
                    <ul className="mt-1.5 space-y-1 text-sm">
                      {entries.map((entry) => (
                        <li key={entry.id} className="flex flex-wrap items-center gap-x-2">
                          <span className="font-mono text-xs text-muted-foreground">
                            {formatDate(entry.recorded_at, locale)}
                          </span>
                          <span className="font-medium text-foreground">{entry.entry_type}</span>
                          <span className="tabular-nums">
                            {entry.direction === "in" ? "+" : "−"}
                            {formatINR(entry.amount)}
                          </span>
                          <span className="text-muted-foreground">{entry.description}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {canVerify ? (
                  <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 lg:flex-row lg:items-end lg:justify-between">
                    <form
                      action={verifyDonationForm}
                      className="grid flex-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
                    >
                      <input type="hidden" name="id" value={donation.id} />
                      <div className="space-y-1.5">
                        <label
                          htmlFor={`ref-${donation.id}`}
                          className="text-xs font-medium text-muted-foreground"
                        >
                          {t("admin.donations.reference")}
                        </label>
                        <Input
                          id={`ref-${donation.id}`}
                          name="reference"
                          required
                          minLength={3}
                          maxLength={120}
                          className="h-9"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label
                          htmlFor={`note-${donation.id}`}
                          className="text-xs font-medium text-muted-foreground"
                        >
                          {t("admin.donations.note")}
                        </label>
                        <Input
                          id={`note-${donation.id}`}
                          name="note"
                          maxLength={500}
                          className="h-9"
                        />
                      </div>
                      <SubmitButton
                        className="h-9 bg-secondary text-secondary-foreground hover:bg-secondary/85"
                      >
                        {t("admin.donations.verify")}
                      </SubmitButton>
                    </form>

                    <form action={markDonationFailedForm} className="shrink-0">
                      <input type="hidden" name="id" value={donation.id} />
                      <SubmitButton variant="ghost" className="h-9 text-muted-foreground">
                        {t("admin.donations.markFailed")}
                      </SubmitButton>
                    </form>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
