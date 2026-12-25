import type { Metadata } from "next";
import Link from "next/link";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/app/actions/notifications";
import { SubmitButton } from "@/components/annai/submit-button";
import { DashboardHeading, EmptyState } from "@/components/dashboard/ui";
import { requireUser } from "@/lib/auth";
import { formatDate, getI18n, pick } from "@/lib/i18n";
import type { NotificationRow } from "@/lib/types";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const { supabase, user } = await requireUser("/dashboard/notifications");
  const { t, locale } = await getI18n();

  const { data } = await supabase
    .from("notifications")
    .select("id, user_id, title_en, title_ta, body_en, body_ta, link, type, read_at, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const notifications = (data as NotificationRow[] | null) ?? [];
  const hasUnread = notifications.some((notification) => !notification.read_at);

  return (
    <div className="space-y-6">
      <DashboardHeading title={t("notifications.title")} lede={t("notifications.lede")}>
        {hasUnread ? (
          <form action={markAllNotificationsRead}>
            <SubmitButton variant="outline" className="h-9">
              {t("notifications.markAll")}
            </SubmitButton>
          </form>
        ) : null}
      </DashboardHeading>

      {notifications.length === 0 ? (
        <EmptyState title={t("notifications.empty")} />
      ) : (
        <ul className="space-y-3">
          {notifications.map((notification) => (
            <li
              key={notification.id}
              className={`rounded-xl border p-5 ${
                notification.read_at
                  ? "border-border bg-card"
                  : "border-secondary/40 bg-secondary/5"
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {!notification.read_at ? (
                      <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                    ) : null}
                    <h2 className="font-heading text-base font-semibold text-primary">
                      {pick(locale, notification.title_en, notification.title_ta)}
                    </h2>
                  </div>
                  <p className="text-sm leading-relaxed text-foreground/80">
                    {pick(locale, notification.body_en, notification.body_ta)}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {notification.link ? (
                      <Link
                        href={notification.link}
                        className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                      >
                        {t("common.view")}
                      </Link>
                    ) : null}
                    <span className="text-xs text-muted-foreground">
                      {formatDate(notification.created_at, locale)}
                    </span>
                  </div>
                </div>

                {!notification.read_at ? (
                  <form action={markNotificationRead} className="shrink-0">
                    <input type="hidden" name="id" value={notification.id} />
                    <SubmitButton variant="ghost" className="h-8 text-sm text-muted-foreground">
                      {t("notifications.markRead")}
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
