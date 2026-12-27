import { redirect } from "next/navigation";
import { OpportunityForm } from "@/components/dashboard/opportunity-form";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { formatDateTime, formatPKR } from "@/lib/utils";
import { OPPORTUNITY_STATUS_LABELS, effectiveOpportunityStatus } from "@/lib/opportunities/lifecycle";
import { CloseOpportunityButton } from "@/components/dashboard/close-opportunity-button";
import Link from "@/components/ui/link";
import { openPostings } from "@/lib/dashboard/counts";

export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const status = (await searchParams).status || "";
  const clinics = store.clinics.filter((c) => c.ownerUserId === session.userId);
  const opportunities = status === "open" ? openPostings(store, session.userId) : store.opportunities.filter((o) => clinics.some((c) => c.id === o.clinicId));
  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Posted Opportunities</h1>
          <p className="mt-1 text-sm text-[#64748B]">Create a fictional assignment within clinic operating hours. No patient information is collected.</p>
          {status === "open" ? <p className="mt-2 text-sm">Showing open postings. <Link href="/dashboard/clinic/opportunities" className="text-[#087F78] hover:underline">Clear filter</Link></p> : null}
        </div>
        <OpportunityForm clinics={clinics.map((clinic) => ({ id: clinic.id, name: clinic.name }))} />
        <div className="space-y-3">
          {opportunities.length === 0 ? <p className="text-sm text-[#64748B]">{status === "open" ? "No open postings." : "No opportunities posted yet."}</p> : null}
          {opportunities.map((opportunity) => (
            <div key={opportunity.id} data-item-id={opportunity.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
              <p className="font-medium text-[#102A36]">{opportunity.title}</p>
              <p className="text-sm text-[#64748B]">{formatDateTime(opportunity.startAt)} · {formatPKR(opportunity.compensation)} · {OPPORTUNITY_STATUS_LABELS[effectiveOpportunityStatus(opportunity, store.applications)]}</p>
              <CloseOpportunityButton opportunityId={opportunity.id} status={opportunity.status} />
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
