import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { formatPKR } from "@/lib/utils";
import { publishedReviewsFor } from "@/lib/reputation/engine";
import { clinicOverviewCounts } from "@/lib/dashboard/counts";
import Link from "next/link";
import { reputationFromStore } from "@/lib/reputation/dataset";
import { weeklyOfferedHours } from "@/lib/demo/hours";
import { marketplaceNow } from "@/lib/marketplace/clock";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();

  const clinics = store.clinics.filter((c) => c.ownerUserId === session.userId);
  const clinicIds = new Set(clinics.map((c) => c.id));
  const resources = store.resources.filter((r) => clinicIds.has(r.clinicId));
  const bookings = store.bookings.filter((b) => clinicIds.has(b.clinicId));
  const completedEngagements = (store.engagements || []).filter((item) => clinicIds.has(item.clinicId) && item.status === "completed");
  const counts = clinicOverviewCounts(store, session.userId);
  const now = marketplaceNow();
  const windowEnd = new Date(now.getTime() + 7 * 86400000);
  const approved = bookings.filter((b) => (b.status === "funded" || b.status === "in_progress") && new Date(b.startAt) >= now && new Date(b.startAt) < windowEnd);
  const approvedHours = approved.reduce((sum, b) => {
    return sum + (new Date(b.endAt).getTime() - new Date(b.startAt).getTime()) / 3600000;
  }, 0);
  const availableHours = clinics.reduce((sum, clinic) => sum + weeklyOfferedHours(clinic, resources.filter((resource) => resource.clinicId === clinic.id), now), 0);
  const utilization = availableHours ? Math.round((approvedHours / availableHours) * 100) : 0;
  const collected = bookings
    .filter((b) => b.status === "completed")
    .reduce((sum, b) => sum + b.totalPrice, 0);
  const resourceCounts = resources.map((resource) => ({
    name: resource.name,
    count: bookings.filter((b) => b.resourceId === resource.id && (b.status === "approved" || b.status === "funded" || b.status === "in_progress" || b.status === "completed")).length,
  }));

  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Clinic Overview</h1>
          <p className="mt-1 text-sm text-[#64748B]">Operational figures from the fictional demonstration store.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[
            ["Available chair hours", availableHours, "/dashboard/clinic/availability"],
            ["Booked chair hours", Math.round(approvedHours), "/dashboard/clinic/bookings?state=funded"],
            ["Chair utilization %", availableHours ? utilization : "No offered hours", "/dashboard/clinic/analytics"],
            ["Pending requests", bookings.filter((b) => b.status === "requested").length, "/dashboard/clinic/bookings?state=requested"],
            ["Open postings", counts.openPostings, "/dashboard/clinic/opportunities?status=open"],
            ["Awaiting deposit", counts.awaitingDeposit, "/dashboard/clinic/payments?state=awaiting"],
            ["Upcoming rentals", counts.upcomingRentals, "/dashboard/clinic/bookings?state=funded"],
            ["Upcoming assignments", counts.upcomingAssignments, "/dashboard/clinic/assignments?view=upcoming"],
            ["Completed rental value", formatPKR(collected), "/dashboard/clinic/analytics"],
            ["Completed engagements", completedEngagements.length, "/dashboard/clinic/bookings?state=completed"],
            ["Published reviews", clinics.reduce((sum, clinic) => sum + publishedReviewsFor(reputationFromStore(store), "clinic", clinic.id).length, 0), "/dashboard/clinic/reviews"],
            ["Reviews to submit", (store.engagements || []).filter((item) => item.status === "completed" && item.clinicOwnerUserId === session.userId && !(store.marketplaceReviews || []).some((review) => review.engagementId === item.id && review.reviewerUserId === session.userId)).length, "/dashboard/clinic/reviews"],
          ].map(([label, value, href]) => (
            <Link key={String(label)} href={String(href)} className="rounded-2xl border border-[#E5EAE9] bg-white p-5 hover:border-[#087F78]">
              <p className="text-sm text-[#64748B]">{String(label)}</p>
              <p className="mt-2 text-3xl font-semibold text-[#102A36]">{value}</p>
            </Link>
          ))}
        </div>
        <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
          <h2 className="font-semibold text-[#102A36]">Most Frequently Booked Resources</h2>
          <div className="mt-4 space-y-3">
            {resourceCounts.map((item) => (
              <div key={item.name}>
                <div className="flex justify-between text-sm">
                  <span>{item.name}</span>
                  <span>{item.count}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-[#F3F6F5]">
                  <div className="h-2 rounded-full bg-[#087F78]" style={{ width: `${Math.min(100, item.count * 25)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-[#64748B]">Outstanding and requested booking amounts are not shown as collected revenue.</p>
      </div>
    </DashboardShell>
  );
}
