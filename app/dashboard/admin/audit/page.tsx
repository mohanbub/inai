import type { Metadata } from "next";
import { DashboardHeading, EmptyState } from "@/components/dashboard/ui";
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
import type { AuditLog } from "@/lib/types";

export const metadata: Metadata = { title: "Audit logs" };

export default async function AdminAuditPage() {
  const { supabase } = await requireAdmin();
  const { t, locale } = await getI18n();

  const { data } = await supabase
    .from("audit_logs")
    .select("id, actor_id, actor_role, action, entity_type, entity_id, metadata, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  const logs = (data as AuditLog[] | null) ?? [];

  return (
    <div className="space-y-6">
      <DashboardHeading title={t("admin.audit.title")} lede={t("admin.audit.lede")} />

      {logs.length === 0 ? (
        <EmptyState title={t("admin.audit.empty")} />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("admin.audit.when")}</TableHead>
                <TableHead>{t("admin.audit.actor")}</TableHead>
                <TableHead>{t("admin.audit.action")}</TableHead>
                <TableHead>{t("admin.audit.entity")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                    {formatDate(log.created_at, locale)}
                  </TableCell>
                  <TableCell className="text-sm">
                    {log.actor_role
                      ? ["user", "organization", "admin"].includes(log.actor_role)
                        ? t(`status.${log.actor_role}` as TranslationKey)
                        : log.actor_role
                      : "—"}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-foreground">
                    {log.action}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {log.entity_type}
                    {log.entity_id ? ` · ${log.entity_id.slice(0, 8)}` : ""}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
