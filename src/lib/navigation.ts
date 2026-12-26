export const publicNav = [
  { href: "/about", key: "about" },
  { href: "/initiatives", key: "initiatives" },
  { href: "/how-it-works", key: "howItWorks" },
  { href: "/volunteer", key: "volunteer" },
  { href: "/organizations", key: "organizations" },
  { href: "/transparency", key: "transparency" },
  { href: "/contact", key: "contact" },
] as const;

export const dashboardNav = [
  { href: "/dashboard", key: "dashboard" },
  { href: "/requests", key: "requests.myTitle" },
  { href: "/requests/new", key: "requests.newTitle" },
  { href: "/volunteer/apply", key: "volunteer.applyTitle" },
  { href: "/profile", key: "dashboard.profile" },
] as const;

export const organizationNav = [
  { href: "/organization", key: "organizations.portalTitle" },
  { href: "/organization/initiatives", key: "organizations.manageInitiatives" },
] as const;

export const adminNav = [
  { href: "/admin", key: "admin.overview" },
  { href: "/admin/requests", key: "admin.requests" },
  { href: "/admin/organizations", key: "admin.organizations" },
  { href: "/admin/initiatives", key: "admin.initiatives" },
  { href: "/admin/volunteers", key: "admin.volunteers" },
  { href: "/admin/users", key: "admin.users" },
  { href: "/admin/reports", key: "admin.reports" },
] as const;

export function getByPath(obj: unknown, path: string): string {
  return path.split(".").reduce<unknown>((acc, part) => {
    if (acc && typeof acc === "object" && part in acc) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, obj) as string ?? path;
}
