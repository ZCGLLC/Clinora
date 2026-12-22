import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/sidebar";
import { EmptyState } from "@/components/ui/empty-state";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();

  const clinics = store.clinics.filter((c) => c.ownerUserId === session.userId);
  const oppIds = new Set(store.opportunities.filter((o) => clinics.some((c) => c.id === o.clinicId)).map((o) => o.id));
  const applications = store.applications.filter((a) => oppIds.has(a.opportunityId));

  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">View Applicants</h1>
          <p className="mt-1 text-sm text-[#64748B]">Live data from the Clinora demonstration store.</p>
        </div>
        
        {applications.length === 0 ? (
          <EmptyState icon={Inbox} title="No applicants yet" description="Applications to your opportunities will appear here." />
        ) : (
          <div className="space-y-3">
            {applications.map((a) => {
              const prac = store.practitioners.find((p) => p.id === a.practitionerId);
              const opp = store.opportunities.find((o) => o.id === a.opportunityId);
              return (
                <div key={a.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                  <p className="font-medium text-[#102A36]">{prac?.displayName}</p>
                  <p className="text-sm text-[#64748B]">{opp?.title} · {a.status}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
