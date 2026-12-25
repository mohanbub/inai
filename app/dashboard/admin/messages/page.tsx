import type { Metadata } from "next";
import { updateMessageStatusForm } from "@/app/actions/admin";
import { FlashBanner } from "@/components/annai/flash-banner";
import { StatusBadge } from "@/components/annai/status-badge";
import { SubmitButton } from "@/components/annai/submit-button";
import { DashboardHeading, EmptyState } from "@/components/dashboard/ui";
import { requireAdmin } from "@/lib/auth";
import { formatDate, getI18n, type TranslationKey } from "@/lib/i18n";
import type { ContactMessage } from "@/lib/types";

export const metadata: Metadata = { title: "Contact messages" };

export default async function AdminMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const { t, locale } = await getI18n();
  const params = await searchParams;

  const { data } = await supabase
    .from("contact_messages")
    .select("id, name, email, subject, message, status, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  const messages = (data as ContactMessage[] | null) ?? [];

  return (
    <div className="space-y-6">
      <DashboardHeading title={t("admin.messages.title")} lede={t("admin.messages.lede")} />

      <FlashBanner
        status={params.status}
        error={params.error}
        successMessages={{ updated: t("admin.messages.updated") }}
      />

      {messages.length === 0 ? (
        <EmptyState title={t("admin.messages.empty")} />
      ) : (
        <ul className="space-y-4">
          {messages.map((message) => (
            <li key={message.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-base font-semibold text-primary">
                      {message.subject}
                    </h2>
                    <StatusBadge
                      status={message.status}
                      label={t(`status.${message.status}` as TranslationKey)}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {message.name} ·{" "}
                    <a
                      href={`mailto:${message.email}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {message.email}
                    </a>
                  </p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatDate(message.created_at, locale)}
                </span>
              </div>

              <p className="mt-3 rounded-lg bg-muted px-4 py-3 text-sm leading-relaxed whitespace-pre-line text-foreground/85">
                {message.message}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {message.status !== "read" ? (
                  <form action={updateMessageStatusForm}>
                    <input type="hidden" name="id" value={message.id} />
                    <input type="hidden" name="status" value="read" />
                    <SubmitButton variant="outline" className="h-8 text-sm">
                      {t("admin.messages.markRead")}
                    </SubmitButton>
                  </form>
                ) : null}
                {message.status !== "archived" ? (
                  <form action={updateMessageStatusForm}>
                    <input type="hidden" name="id" value={message.id} />
                    <input type="hidden" name="status" value="archived" />
                    <SubmitButton variant="ghost" className="h-8 text-sm text-muted-foreground">
                      {t("admin.messages.archive")}
                    </SubmitButton>
                  </form>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
