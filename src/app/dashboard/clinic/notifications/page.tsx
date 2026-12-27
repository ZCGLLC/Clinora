import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { EmptyState } from "@/components/ui/empty-state";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import Link from "@/components/ui/link";
import { MarkNotificationsRead } from "@/components/dashboard/mark-notifications-read";
import { formatDateTime } from "@/lib/utils";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const notifications = store.notifications.filter((item) => item.userId === session.userId);
  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Notifications</h1>
          <p className="mt-1 text-sm text-[#64748B]">Demonstration alerts for bookings, reviews and verification. These are fictional.</p>
          <MarkNotificationsRead />
        </div>
        {notifications.length === 0 ? (
          <EmptyState icon={Inbox} title="You Are All Caught Up" description="Clinic notifications will appear here." />
        ) : (
          <div className="space-y-3">
            {notifications.map((item) => (
              <div key={item.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                <p className="font-medium text-[#102A36]">{item.title}</p>
                <p className="text-sm text-[#64748B]">{item.body}</p>
                <p className="text-xs text-[#64748B]">{formatDateTime(item.createdAt)}{item.read ? "" : " · Unread"}</p>
                {item.href ? <Link href={item.href} className="mt-2 inline-block text-sm text-[#087F78] hover:underline">Open related record</Link> : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
