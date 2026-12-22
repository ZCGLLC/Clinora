import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("practitioner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();

  const practitioner = store.practitioners.find((p) => p.userId === session.userId);
  const bookings = store.bookings.filter((b) => b.practitionerId === practitioner?.id);
  const completedEngagements = (store.engagements || []).filter((item) => item.practitionerId === practitioner?.id && item.status === "completed");
  const applications = store.applications.filter((a) => a.practitionerId === practitioner?.id);
  const invitations = store.invitations.filter((i) => i.practitionerId === practitioner?.id && i.status === "sent");
  const notifications = store.notifications.filter((n) => n.userId === session.userId && !n.read);
  const savedClinics = store.favorites.filter((f) => f.userId === session.userId && f.entityType === "clinic");
  const savedOpps = store.favorites.filter((f) => f.userId === session.userId && f.entityType === "opportunity");

  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Overview</h1>
          <p className="mt-1 text-sm text-[#64748B]">Your demonstration workspace for bookings, applications and verification.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Requested bookings", bookings.filter((b) => b.status === "requested").length],
            ["Confirmed bookings", bookings.filter((b) => b.status === "approved").length],
            ["Completed bookings", Math.max(bookings.filter((b) => b.status === "completed").length, completedEngagements.length)],
            ["Cancelled bookings", bookings.filter((b) => b.status === "cancelled").length],
            ["Pending applications", applications.filter((a) => a.status === "submitted").length],
            ["Invitations", invitations.length],
            ["Saved clinics", savedClinics.length],
            ["Unread notifications", notifications.length],
            ["Reviews to submit", (store.engagements || []).filter((item) => item.status === "completed" && item.practitionerUserId === session.userId && !(store.marketplaceReviews || []).some((review) => review.engagementId === item.id && review.reviewerUserId === session.userId)).length],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
              <p className="text-sm text-[#64748B]">{String(label)}</p>
              <p className="mt-2 text-3xl font-semibold text-[#102A36]">{Number(value)}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
            <h2 className="font-semibold text-[#102A36]">Verification progress</h2>
            <p className="mt-2 text-sm text-[#64748B]">Status: {practitioner?.verificationStatus?.replaceAll("_", " ") || "Not started"}</p>
            <p className="mt-1 text-sm text-[#64748B]">Profile completion: {practitioner?.profileCompletion ?? 0}%</p>
            <Link href="/dashboard/practitioner/verification" className="mt-3 inline-block text-sm text-[#087F78] hover:underline">Open verification centre</Link>
          </div>
          <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
            <h2 className="font-semibold text-[#102A36]">Recommended opportunities</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {store.opportunities.filter((o) => o.status === "open").slice(0, 4).map((o) => (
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
