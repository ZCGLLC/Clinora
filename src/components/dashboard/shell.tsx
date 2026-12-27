import { logoutAction } from "@/lib/auth/actions";
import type { SessionPayload } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import type { NavItem } from "@/components/dashboard/nav-items";
import { DashboardSwitcher } from "@/components/dashboard/dashboard-switcher";
import { DraftCacheClear, LogoutForm } from "@/components/layout/draft-cache-clear";

export function DashboardShell({
  session,
  title,
  items,
  children,
}: {
  session: SessionPayload;
  title: string;
  items: NavItem[];
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-[#FAFBFA]">
      <DraftCacheClear userId={session.userId} />
      <DashboardSidebar
        title={title}
        items={items.map((item) => ({ href: item.href, label: item.label }))}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <nav className="flex gap-2 overflow-x-auto border-b border-[#E5EAE9] bg-white px-4 py-3 md:hidden" aria-label="Dashboard">
          {items.map((item) => (
            <a key={item.href} href={item.href} className="whitespace-nowrap rounded-full border border-[#E5EAE9] px-3 py-1.5 text-xs text-[#102A36]">
              {item.label}
            </a>
          ))}
        </nav>
        <header className="flex items-center justify-between gap-4 border-b border-[#E5EAE9] bg-white px-4 py-4 md:px-6">
          <div>
            <p className="text-sm text-[#64748B]">Signed in as</p>
            <p className="font-medium text-[#102A36]">{session.fullName}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DashboardSwitcher roles={session.roles} />
            <LogoutForm action={logoutAction}>
              <Button type="submit" variant="outline" size="sm">
                Log out
              </Button>
            </LogoutForm>
          </div>
        </header>
        <main className="flex-1 p-6 md:p-8">{children}</main>
      </div>
    </div>
  );
}
