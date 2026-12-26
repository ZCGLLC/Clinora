import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { adminNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { isOpportunityPubliclyOpen } from "@/lib/opportunities/lifecycle";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();

  const pendingPractitioners = store.practitioners.filter((p) => p.verificationStatus === "pending_review" || p.verificationStatus === "additional_info_required");
  const pendingClinics = store.clinics.filter((c) => c.verificationStatus === "pending_review" || c.verificationStatus === "additional_info_required");

  return (
    <DashboardShell session={session} title="Administration" items={adminNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Platform Overview</h1>
          <p className="mt-1 text-sm text-[#64748B]">Isolated administrative preview using fictional data.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Practitioners" value={store.practitioners.length} />
          <Stat label="Clinics" value={store.clinics.length} />
          <Stat label="Approved practitioners" value={store.practitioners.filter((p) => p.verificationStatus === "verified").length} />
          <Stat label="Pending verifications" value={pendingPractitioners.length} />
          <Stat label="Pending clinic approvals" value={pendingClinics.length} />
          <Stat label="Open opportunities" value={store.opportunities.filter((o) => isOpportunityPubliclyOpen(o, store.applications)).length} />
          <Stat label="Booking activity" value={store.bookings.length} />
          <Stat label="Audit events" value={store.auditLogs.length} />
        </div>
      </div>
    </DashboardShell>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
      <p className="text-sm text-[#64748B]">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-[#102A36]">{value}</p>
    </div>
  );
}
