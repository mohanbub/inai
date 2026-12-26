import { getDictionary } from "@/i18n";
import { getByPath, dashboardNav, organizationNav, adminNav } from "@/lib/navigation";
import { DashboardNav } from "./dashboard-nav";
import { Badge } from "./ui/badge";
import type { Profile } from "@/types/domain";

export async function DashboardShell({
  user,
  children,
}: {
  user: Profile;
  children: React.ReactNode;
}) {
  const { t } = await getDictionary();
  const items = [
    ...dashboardNav.map((i) => ({ href: i.href, label: getByPath(t, i.key) })),
    ...(user.role === "organization" || user.role === "admin"
      ? organizationNav.map((i) => ({ href: i.href, label: getByPath(t, i.key) }))
      : []),
    ...(user.role === "admin" ? adminNav.map((i) => ({ href: i.href, label: getByPath(t, i.key) })) : []),
  ];
  const unique = items.filter((item, idx) => items.findIndex((x) => x.href === item.href) === idx);

  return (
    <div className="container-page grid gap-8 py-10 lg:grid-cols-12">
      <aside className="space-y-6 lg:col-span-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700">{user.role}</p>
          <p className="mt-1 text-lg font-bold text-navy-900">{user.full_name}</p>
          <p className="mt-0.5 text-xs text-slate-500">{user.district}</p>
          <Badge variant="teal" className="mt-3 capitalize">{user.role}</Badge>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <DashboardNav items={unique} title={t.dashboard.title} />
        </div>
      </aside>
      <div className="lg:col-span-9">{children}</div>
    </div>
  );
}
