import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "lucide-react";
import { StatusBadge } from "@/components/annai/status-badge";
import { DashboardHeading, EmptyState } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { formatDate, formatINR, getI18n, pick, type TranslationKey } from "@/lib/i18n";

export const metadata: Metadata = { title: "My contributions" };

type DonationRow = {
  id: string;
  reference_code: string;
  amount: string | number;
  status: string;
  payment_gateway: string;
  gateway_payment_id: string | null;
  verified_at: string | null;
  created_at: string;
  notes: string | null;
  initiatives:
    | { title_en: string; title_ta: string; slug: string }
    | { title_en: string; title_ta: string; slug: string }[]
    | null;
};

export default async function DonationsPage() {
  const { supabase, user } = await requireUser("/dashboard/donations");
  const { t, locale } = await getI18n();

  const { data } = await supabase
    .from("donations")
    .select(
      "id, reference_code, amount, status, payment_gateway, gateway_payment_id, verified_at, created_at, notes, initiatives(title_en, title_ta, slug)",
    )
    .eq("donor_id", user.id)
    .order("created_at", { ascending: false });

  const donations = (data as DonationRow[] | null) ?? [];

  return (
    <div className="space-y-6">
      <DashboardHeading title={t("donations.title")} lede={t("donations.lede")} />

      <p className="flex max-w-3xl gap-2.5 rounded-lg bg-muted px-4 py-3 text-sm leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        {t("donations.statusNote")}
      </p>

      {donations.length === 0 ? (
        <EmptyState title={t("donations.empty")}>
          <Button asChild variant="outline" className="h-9">
            <Link href="/initiatives">{t("donations.explore")}</Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("donations.initiative")}</TableHead>
                <TableHead>{t("donations.reference")}</TableHead>
                <TableHead className="text-right">{t("common.amount")}</TableHead>
                <TableHead>{t("common.status")}</TableHead>
                <TableHead className="text-right">{t("common.date")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {donations.map((donation) => {
                const initiative = Array.isArray(donation.initiatives)
                  ? donation.initiatives[0]
                  : donation.initiatives;
                return (
                  <TableRow key={donation.id}>
                    <TableCell className="font-medium text-foreground">
                      {initiative ? (
                        <Link
                          href={`/initiatives/${initiative.slug}`}
                          className="underline-offset-4 hover:underline"
                        >
                          {pick(locale, initiative.title_en, initiative.title_ta)}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {donation.reference_code}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatINR(donation.amount)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={donation.status}
                        label={t(`status.${donation.status}` as TranslationKey)}
                      />
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">
                      {formatDate(donation.created_at, locale)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
