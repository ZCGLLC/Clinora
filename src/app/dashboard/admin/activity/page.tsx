import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { adminNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();

  return (
    <DashboardShell session={session} title="Administration" items={adminNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Platform Activity</h1>
          <p className="mt-1 text-sm text-[#64748B]">Fictional demonstration records for product exploration.</p>
        </div>
        
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5"><p className="text-sm text-[#64748B]">Users</p><p className="mt-2 text-3xl font-semibold">{store.users.length}</p></div>
          <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5"><p className="text-sm text-[#64748B]">Bookings</p><p className="mt-2 text-3xl font-semibold">{store.bookings.length}</p></div>
          <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5"><p className="text-sm text-[#64748B]">Messages</p><p className="mt-2 text-3xl font-semibold">{store.messages.length}</p></div>
        </div>
      </div>
    </DashboardShell>
  );
}
