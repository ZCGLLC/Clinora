import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { publishedReviewsFor } from "@/lib/reputation/engine";
import { chairUtilization, depositsDue, engagementView, openPostings, pendingReviews, roleDeals } from "@/lib/dashboard/counts";
import Link from "@/components/ui/link";
import { reputationFromStore } from "@/lib/reputation/dataset";
import { marketplaceNow } from "@/lib/marketplace/clock";
import { financialSummary } from "@/lib/money/summary";
import { formatPkrFromPaisa } from "@/lib/money/settlement";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();

  const clinics = store.clinics.filter((c) => c.ownerUserId === session.userId);
  const clinicIds = new Set(clinics.map((c) => c.id));
  const resources = store.resources.filter((r) => clinicIds.has(r.clinicId));
  const bookings = store.bookings.filter((b) => clinicIds.has(b.clinicId));
  const now = marketplaceNow();
  const count = (view: Parameters<typeof engagementView>[3]) => engagementView(store, "clinic", session.userId, view, now).length;
  const utilization = chairUtilization(store, session.userId, now);
  const collected = roleDeals(store, "clinic", session.userId)
    .filter((deal) => deal.kind === "rental")
    .reduce((sum, deal) => sum + financialSummary(deal, store.ledger, store.dealEvents).releasedPaisa, 0);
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
            ["Available chair hours", utilization.available, "/dashboard/clinic/availability"],
            ["Booked chair hours", Math.round(utilization.booked), "/dashboard/clinic/bookings?state=booked-hours"],
            ["Chair utilization %", utilization.percent === null ? "No offered hours" : `${utilization.percent}%`, "/dashboard/clinic/analytics"],
            ["Pending requests", count("requested"), "/dashboard/clinic/bookings?state=requested"],
            ["Open postings", openPostings(store, session.userId, now).length, "/dashboard/clinic/opportunities?status=open"],
            ["Awaiting deposit", depositsDue(store, "clinic", session.userId).length, "/dashboard/clinic/payments?state=awaiting"],
            ["Upcoming rentals", count("upcoming-rentals"), "/dashboard/clinic/bookings?state=upcoming-rentals"],
            ["Upcoming assignments", count("upcoming-assignments"), "/dashboard/clinic/assignments?view=upcoming"],
            ["Settled rental payouts", formatPkrFromPaisa(collected), "/dashboard/clinic/analytics"],
            ["Completed engagements", count("completed"), "/dashboard/clinic/bookings?state=completed"],
            ["Cancelled engagements", count("cancelled"), "/dashboard/clinic/bookings?state=cancelled"],
            ["Published reviews", clinics[0] ? publishedReviewsFor(reputationFromStore(store), "clinic", clinics[0].id).length : 0, "/dashboard/clinic/reviews?tab=received"],
            ["Reviews to submit", pendingReviews(store, "clinic", session.userId, now.getTime()).length, "/dashboard/clinic/reviews?tab=pending"],
          ].map(([label, value, href]) => (
            <Link key={String(label)} data-card={String(label)} prefetch={false} href={String(href)} className="rounded-2xl border border-[#E5EAE9] bg-white p-5 hover:border-[#087F78]">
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
