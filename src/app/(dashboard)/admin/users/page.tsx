import { getDictionary } from "@/i18n";
import { requireAdmin } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data";
import { PageHeader, StatusBadge } from "@/components/common";
import { Card } from "@/components/ui/card";
import { RoleChangeForm } from "@/features/admin/admin-forms";
import { formatDate } from "@/lib/utils";

export default async function AdminUsersPage() {
  const actor = await requireAdmin();
  const { t } = await getDictionary();
  const users = await getRepository().listUsers();
  return (
    <div className="space-y-6">
      <PageHeader title={t.admin.users} subtitle={t.admin.auditNote} />
      <div className="space-y-4">
        {users.map((user) => (
          <Card key={user.id} className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-navy-900">{user.full_name}</h3>
                  <StatusBadge value={user.role} t={t} />
                </div>
                <p className="text-xs text-slate-500">
                  {user.email} · {user.district} · {formatDate(user.created_at)}
                </p>
              </div>
              {user.id !== actor.id && <RoleChangeForm t={t} userId={user.id} role={user.role} />}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
