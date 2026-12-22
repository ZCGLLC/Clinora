import { logoutAction } from "@/lib/auth/actions";
import type { SessionPayload } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { DashboardSidebar, type NavItem } from "@/components/dashboard/sidebar";
import { DashboardSwitcher } from "@/components/dashboard/dashboard-switcher";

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
      <DashboardSidebar title={title} items={items} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-[#E5EAE9] bg-white px-6 py-4">
          <div>
            <p className="text-sm text-[#64748B]">Signed in as</p>
            <p className="font-medium text-[#102A36]">{session.fullName}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <DashboardSwitcher roles={session.roles} />
            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="sm">
                Log out
              </Button>
            </form>
          </div>
        </header>
        <main className="flex-1 p-6 md:p-8">{children}</main>
      </div>
    </div>
  );
}
