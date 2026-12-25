import type { Metadata } from "next";
import { setUserRoleForm } from "@/app/actions/admin";
import { FlashBanner } from "@/components/annai/flash-banner";
import { SubmitButton } from "@/components/annai/submit-button";
import { DashboardHeading } from "@/components/dashboard/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth";
import { formatDate, getI18n, type TranslationKey } from "@/lib/i18n";
import type { Profile } from "@/lib/types";

export const metadata: Metadata = { title: "User management" };

const selectClass =
  "h-8 rounded-lg border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; error?: string }>;
}) {
  const { supabase, profile: currentUser } = await requireAdmin();
  const { t, locale } = await getI18n();
  const params = await searchParams;

  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, phone, city, locale, role, avatar_url, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  const users = (data as Profile[] | null) ?? [];

  return (
    <div className="space-y-6">
      <DashboardHeading title={t("admin.users.title")} lede={t("admin.users.lede")} />

      <FlashBanner
        status={params.status}
        error={params.error}
        successMessages={{ updated: t("admin.users.updated") }}
      />

      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("profile.name")}</TableHead>
              <TableHead>{t("profile.city")}</TableHead>
              <TableHead>{t("admin.users.joined")}</TableHead>
              <TableHead>{t("admin.users.role")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => {
              const isSelf = user.id === currentUser.id;
              return (
                <TableRow key={user.id}>
                  <TableCell>
                    <p className="font-medium text-foreground">
                      {user.full_name || "—"}
                      {isSelf ? (
                        <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                          {t("admin.users.you")}
                        </span>
                      ) : null}
                    </p>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{user.city ?? "—"}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(user.created_at, locale)}
                  </TableCell>
                  <TableCell>
                    {isSelf ? (
                      <span className="text-sm font-medium text-primary">
                        {t(`status.${user.role}` as TranslationKey)}
                      </span>
                    ) : (
                      <form action={setUserRoleForm} className="flex items-center gap-2">
                        <input type="hidden" name="user_id" value={user.id} />
                        <label htmlFor={`role-${user.id}`} className="sr-only">
                          {t("admin.users.role")}
                        </label>
                        <select
                          id={`role-${user.id}`}
                          name="role"
                          defaultValue={user.role}
                          className={selectClass}
                        >
                          <option value="user">{t("status.user")}</option>
                          <option value="organization">{t("status.organization")}</option>
                          <option value="admin">{t("status.admin")}</option>
                        </select>
                        <SubmitButton variant="outline" size="sm" className="h-8">
                          {t("admin.users.update")}
                        </SubmitButton>
                      </form>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
