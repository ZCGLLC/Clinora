import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { formatPKR } from "@/lib/utils";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  const store = await getDemoStore();
  const practitioner = store.practitioners.find((item) => item.userId === session.userId);
  const bookings = store.bookings.filter((item) => item.practitionerId === practitioner?.id);
  const completed = bookings.filter((item) => item.status === "completed");
  const upcoming = bookings.filter((item) => ["requested", "awaiting_deposit", "approved", "funded", "in_progress"].includes(item.status));
  const completedEngagements = (store.engagements || []).filter((item) => item.practitionerId === practitioner?.id && item.status === "completed");
  const total = completed.reduce((sum, item) => sum + item.totalPrice, 0);
  const upcomingTotal = upcoming.reduce((sum, item) => sum + item.totalPrice, 0);
  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <h1 className="text-2xl font-semibold text-[#102A36]">Earnings Summary</h1>
      <p className="mt-1 text-sm text-[#64748B]">Demonstration figures only. These are not collected payments and they are not historical market results.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
          <p className="text-sm text-[#64748B]">Completed booking totals</p>
          <p className="mt-2 text-3xl font-semibold text-[#102A36]">{formatPKR(total)}</p>
          <p className="mt-1 text-sm text-[#64748B]">{completed.length} completed bookings with a recorded rental amount</p>
        </div>
        <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
          <p className="text-sm text-[#64748B]">Upcoming booking amounts</p>
          <p className="mt-2 text-3xl font-semibold text-[#102A36]">{formatPKR(upcomingTotal)}</p>
          <p className="mt-1 text-sm text-[#64748B]">{upcoming.length} requested, awaiting deposit, or confirmed bookings</p>
        </div>
        <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
          <p className="text-sm text-[#64748B]">Completed engagements</p>
          <p className="mt-2 text-3xl font-semibold text-[#102A36]">{completedEngagements.length}</p>
          <p className="mt-1 text-sm text-[#64748B]">Includes demonstration rentals and assignments used for reviews</p>
        </div>
      </div>
      <Link href="/earnings-calculator?role=practitioner" className="mt-4 inline-block text-sm text-[#087F78]">Open earnings calculator</Link>
    </DashboardShell>
  );
}
