import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { adminNav } from "@/components/dashboard/sidebar";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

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
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Admin overview</h1>
          <p className="mt-1 text-sm text-[#64748B]">Live data from the Clinora demonstration store.</p>
        </div>
        
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5"><p className="text-sm text-[#64748B]">Practitioners pending</p><p className="mt-2 text-3xl font-semibold text-[#102A36]">{pendingPractitioners.length}</p></div>
          <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5"><p className="text-sm text-[#64748B]">Clinics pending</p><p className="mt-2 text-3xl font-semibold text-[#102A36]">{pendingClinics.length}</p></div>
          <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5"><p className="text-sm text-[#64748B]">Open opportunities</p><p className="mt-2 text-3xl font-semibold text-[#102A36]">{store.opportunities.filter((o) => o.status === "open").length}</p></div>
          <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5"><p className="text-sm text-[#64748B]">Audit events</p><p className="mt-2 text-3xl font-semibold text-[#102A36]">{store.auditLogs.length}</p></div>
        </div>

      </div>
    </DashboardShell>
  );
}
