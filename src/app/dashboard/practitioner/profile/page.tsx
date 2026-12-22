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
  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">My Profile</h1>
          <p className="mt-1 text-sm text-[#64748B]">Fictional demonstration records for product exploration.</p>
        </div>
        
        <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
          <p className="font-medium text-[#102A36]">{practitioner?.displayName || session.fullName}</p>
          <p className="mt-1 text-sm text-[#64748B]">{practitioner?.primarySpecialty || "Complete onboarding to finish your profile"}</p>
          <p className="mt-4 text-sm text-[#64748B]">Completion: {practitioner?.profileCompletion ?? 0}%</p>
        </div>

      </div>
    </DashboardShell>
  );
}
