import Link from "@/components/ui/link";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { EngagementCard, EngagementList } from "@/components/dashboard/engagement-list";
import { clinicNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { engagementView, engagementsFor } from "@/lib/dashboard/counts";
import { formatDateTime, formatPKR } from "@/lib/utils";

export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string; page?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const { view, page } = await searchParams;
  const clinicIds = new Set(store.clinics.filter((clinic) => clinic.ownerUserId === session.userId).map((clinic) => clinic.id));
  const upcoming = engagementView(store, "clinic", session.userId, "upcoming-assignments");
  const opportunities = store.opportunities.filter((item) => clinicIds.has(item.clinicId));
  const history = engagementsFor(store, "clinic", session.userId)
    .filter((row) => row.kind === "assignment" && (row.state === "completed" || row.state === "cancelled"))
    .sort((a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime());

  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Upcoming Assignments</h1>
          <p className="mt-1 text-sm text-[#64748B]">Posted visiting opportunities and fictional assignment records for this demonstration clinic.</p>
        </div>
        {view === "upcoming" ? (
          <EngagementList
            store={store}
            role="clinic"
            view="upcoming-assignments"
            rows={upcoming}
            page={page}
            hrefFor={(next) => `/dashboard/clinic/assignments?view=upcoming&page=${next}`}
            clearHref="/dashboard/clinic/assignments"
          />
        ) : (
          <>
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-[#102A36]">Funded Upcoming Assignments</h2>
              {upcoming.length === 0 ? <p className="text-sm text-[#64748B]">No funded upcoming assignments.</p> : upcoming.map((row) => <EngagementCard key={row.id} store={store} role="clinic" row={row} />)}
            </section>
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-[#102A36]">Posted Opportunities</h2>
              {opportunities.length === 0 ? <p className="text-sm text-[#64748B]">No opportunities posted yet.</p> : opportunities.map((opportunity) => (
                <div key={opportunity.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                  <p className="font-medium text-[#102A36]">{opportunity.title}</p>
                  <p className="text-sm text-[#64748B]">{formatDateTime(opportunity.startAt)} · {formatPKR(((store.deals || []).find((deal) => deal.opportunityId === opportunity.id && deal.quote)?.quote?.basePaisa || opportunity.compensation * 100) / 100)} · {opportunity.status}</p>
                  <Link prefetch={false} href={`/opportunities/${opportunity.id}`} className="mt-2 inline-block text-sm text-[#087F78] hover:underline">View listing</Link>
                </div>
              ))}
            </section>
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-[#102A36]">Assignment History</h2>
              {history.length === 0 ? <p className="text-sm text-[#64748B]">No visiting assignments recorded yet.</p> : history.map((row) => <EngagementCard key={row.id} store={store} role="clinic" row={row} />)}
            </section>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
