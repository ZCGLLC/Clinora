import Link from "@/components/ui/link";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { isOpportunityPubliclyOpen } from "@/lib/opportunities/lifecycle";
import { depositsDue, engagementView, openInvitations, pendingApplications, pendingReviews, savedClinics, unreadNotifications } from "@/lib/dashboard/counts";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("practitioner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();

  const practitioner = store.practitioners.find((p) => p.userId === session.userId);
  const savedOpps = store.favorites.filter((f) => f.userId === session.userId && f.entityType === "opportunity");
  const count = (view: Parameters<typeof engagementView>[3]) => engagementView(store, "practitioner", session.userId, view).length;

  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Overview</h1>
          <p className="mt-1 text-sm text-[#64748B]">Your demonstration workspace for bookings, applications and verification.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Requested bookings", count("requested"), "/dashboard/practitioner/bookings?state=requested"],
            ["Awaiting deposit", depositsDue(store, "practitioner", session.userId).length, "/dashboard/practitioner/payments?state=awaiting"],
            ["Confirmed bookings", count("confirmed"), "/dashboard/practitioner/bookings?state=confirmed"],
            ["Completed bookings", count("completed"), "/dashboard/practitioner/bookings?state=completed"],
            ["Cancelled bookings", count("cancelled"), "/dashboard/practitioner/bookings?state=cancelled"],
            ["Pending applications", pendingApplications(store, session.userId).length, "/dashboard/practitioner/applications?state=pending"],
            ["Invitations", openInvitations(store, session.userId).length, "/dashboard/practitioner/invitations?state=open"],
            ["Saved clinics", savedClinics(store, session.userId).length, "/dashboard/practitioner/saved"],
            ["Unread notifications", unreadNotifications(store, session.userId).length, "/dashboard/practitioner/notifications?state=unread"],
            ["Reviews to submit", pendingReviews(store, "practitioner", session.userId).length, "/dashboard/practitioner/reviews?tab=pending"],
          ].map(([label, value, href]) => (
            <Link key={String(label)} data-card={String(label)} prefetch={false} href={String(href)} className="rounded-2xl border border-[#E5EAE9] bg-white p-5 hover:border-[#087F78]">
              <p className="text-sm text-[#64748B]">{String(label)}</p>
              <p className="mt-2 text-3xl font-semibold text-[#102A36]">{Number(value)}</p>
            </Link>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
            <h2 className="font-semibold text-[#102A36]">Verification Progress</h2>
            <p className="mt-2 text-sm text-[#64748B]">Status: {practitioner?.verificationStatus?.replaceAll("_", " ") || "Not started"}</p>
            <p className="mt-1 text-sm text-[#64748B]">Profile completion: {practitioner?.profileCompletion ?? 0}%</p>
            <Link href="/dashboard/practitioner/verification" className="mt-3 inline-block text-sm text-[#087F78] hover:underline">Open verification centre</Link>
          </div>
          <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
            <h2 className="font-semibold text-[#102A36]">Recommended Opportunities</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {store.opportunities.filter((o) => isOpportunityPubliclyOpen(o, store.applications)).slice(0, 4).map((o) => (
                <li key={o.id}>
                  <Link href={`/opportunities/${o.id}`} className="text-[#087F78] hover:underline">{o.title}</Link>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-[#64748B]">Saved opportunities: {savedOpps.length}</p>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
