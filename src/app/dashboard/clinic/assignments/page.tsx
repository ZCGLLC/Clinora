import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const clinics = store.clinics.filter((c) => c.ownerUserId === session.userId);
  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Upcoming Assignments</h1>
          <p className="mt-1 text-sm text-[#64748B]">Fictional demonstration records for product exploration.</p>
        </div>
        
        <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5 text-sm text-[#64748B]">
          <p>Upcoming Assignments for {clinics.length} clinic(s) under your account.</p>
          <p className="mt-2">Use onboarding or marketplace tools to manage the underlying records.</p>
        </div>
      </div>
    </DashboardShell>
  );
}
