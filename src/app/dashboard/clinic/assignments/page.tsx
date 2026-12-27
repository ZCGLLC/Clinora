import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { formatDateTime, formatPKR } from "@/lib/utils";

export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const view = (await searchParams).view || "";
  const clinics = store.clinics.filter((clinic) => clinic.ownerUserId === session.userId);
  const clinicIds = new Set(clinics.map((clinic) => clinic.id));
  const upcomingDeals = (store.deals || []).filter((deal) => clinicIds.has(deal.clinicId) && deal.kind === "assignment" && ["funded", "in_progress"].includes(deal.status));
  const opportunities = view === "upcoming" ? [] : store.opportunities.filter((item) => clinicIds.has(item.clinicId));
  const assignments = (store.engagements || []).filter((item) => clinicIds.has(item.clinicId) && item.kind === "visiting_assignment");

  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Upcoming Assignments</h1>
          <p className="mt-1 text-sm text-[#64748B]">Posted visiting opportunities and fictional assignment records for this demonstration clinic.</p>
          {view === "upcoming" ? <p className="mt-2 text-sm text-[#102A36]">Showing funded upcoming assignments. <Link href="/dashboard/clinic/assignments" className="text-[#087F78] hover:underline">Clear filter</Link></p> : null}
        </div>
        {view === "upcoming" ? (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[#102A36]">Funded Upcoming Assignments</h2>
            {upcomingDeals.length === 0 ? <p className="text-sm text-[#64748B]">No funded upcoming assignments.</p> : upcomingDeals.map((deal) => {
              const practitioner = store.practitioners.find((profile) => profile.id === deal.practitionerId);
              return (
                <div key={deal.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                  <p className="font-medium text-[#102A36]">{practitioner?.displayName || "Practitioner"}</p>
                  <p className="text-sm text-[#64748B]">{formatDateTime(deal.sessionStartAt)} · {deal.status}</p>
                  <Link href={`/dashboard/clinic/payments/${deal.id}`} className="mt-2 inline-block text-sm text-[#087F78] hover:underline">Open payment</Link>
                </div>
              );
            })}
          </section>
        ) : null}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[#102A36]">Posted Opportunities</h2>
          {opportunities.length === 0 ? <p className="text-sm text-[#64748B]">No opportunities posted yet.</p> : opportunities.map((opportunity) => (
            <div key={opportunity.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
              <p className="font-medium text-[#102A36]">{opportunity.title}</p>
              <p className="text-sm text-[#64748B]">{formatDateTime(opportunity.startAt)} · {formatPKR(((store.deals || []).find((deal) => deal.opportunityId === opportunity.id && deal.quote)?.quote?.basePaisa || opportunity.compensation * 100) / 100)} · {opportunity.status}</p>
              <Link href={`/opportunities/${opportunity.id}`} className="mt-2 inline-block text-sm text-[#087F78] hover:underline">View listing</Link>
            </div>
          ))}
        </section>
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[#102A36]">Assignment History</h2>
          {assignments.length === 0 ? <p className="text-sm text-[#64748B]">No visiting assignments recorded yet.</p> : assignments.map((item) => {
            const practitioner = store.practitioners.find((profile) => profile.id === item.practitionerId);
            return (
              <div key={item.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                <p className="font-medium text-[#102A36]">{item.label}</p>
                <p className="text-sm text-[#64748B]">{practitioner?.displayName} · {item.status} · {formatDateTime(item.scheduledAt)}</p>
              </div>
            );
          })}
        </section>
      </div>
    </DashboardShell>
  );
}
