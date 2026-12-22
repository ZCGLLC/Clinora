import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { EmptyState } from "@/components/ui/empty-state";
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
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">My Clinics</h1>
          <p className="mt-1 text-sm text-[#64748B]">Fictional demonstration records for product exploration.</p>
        </div>
        
        {clinics.length === 0 ? (
          <EmptyState icon={Inbox} title="No clinics yet" description="Complete clinic onboarding to add your first location." />
        ) : (
          <div className="space-y-3">
            {clinics.map((c) => (
              <div key={c.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                <p className="font-medium text-[#102A36]">{c.name}</p>
                <p className="text-sm text-[#64748B]">{c.area}, {c.city} · {c.verificationStatus.replaceAll("_", " ")}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
