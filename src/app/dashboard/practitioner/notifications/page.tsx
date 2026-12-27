import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { EmptyState } from "@/components/ui/empty-state";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import Link from "@/components/ui/link";
import { MarkNotificationsRead } from "@/components/dashboard/mark-notifications-read";
import { formatDateTime } from "@/lib/utils";
import { unreadNotifications } from "@/lib/dashboard/counts";

export default async function Page({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("practitioner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const unread = (await searchParams).state === "unread";
  const notifications = unread ? unreadNotifications(store, session.userId) : store.notifications.filter((n) => n.userId === session.userId);
  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Notifications</h1>
          <p className="mt-1 text-sm text-[#64748B]">Fictional demonstration records for product exploration.</p>
          {unread ? <p className="mt-2 text-sm">Showing unread notifications. <Link prefetch={false} href="/dashboard/practitioner/notifications" className="text-[#087F78] hover:underline">Clear filter</Link></p> : null}
          {unread ? (notifications.length ? <MarkNotificationsRead manual /> : null) : <MarkNotificationsRead />}
        </div>
        
        {notifications.length === 0 ? (
          <EmptyState icon={Inbox} title="You're All Caught Up" description="Notifications about bookings and verification will appear here." />
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div key={n.id} data-item-id={n.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                <p className="font-medium text-[#102A36]">{n.title}</p>
                <p className="text-sm text-[#64748B]">{n.body}</p>
                <p className="text-xs text-[#64748B]">{formatDateTime(n.createdAt)}{n.read ? "" : " · Unread"}</p>
                {n.href ? <Link href={n.href} className="mt-2 inline-block text-sm text-[#087F78] hover:underline">Open related record</Link> : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
