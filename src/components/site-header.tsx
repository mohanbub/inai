import { getCurrentUser } from "@/lib/auth/guards";
import { Logo } from "./logo";
import { NavMenu } from "./nav-menu";

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="container-page relative flex h-18 items-center justify-between py-3">
        <Logo />
        <NavMenu role={user?.role ?? null} />
      </div>
    </header>
  );
}
