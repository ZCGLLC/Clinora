import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { EmptyState } from "@/components/ui/empty-state";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("practitioner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const notifications = store.notifications.filter((n) => n.userId === session.userId);
  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Notifications</h1>
          <p className="mt-1 text-sm text-[#64748B]">Fictional demonstration records for product exploration.</p>
        </div>
        
        {notifications.length === 0 ? (
          <EmptyState icon={Inbox} title="You're all caught up" description="Notifications about bookings and verification will appear here." />
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div key={n.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                <p className="font-medium text-[#102A36]">{n.title}</p>
                <p className="text-sm text-[#64748B]">{n.body}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
