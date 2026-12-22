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
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Verification Center</h1>
          <p className="mt-1 text-sm text-[#64748B]">Fictional demonstration records for product exploration.</p>
        </div>
        
        <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
          <p className="text-sm text-[#64748B]">Current status</p>
          <p className="mt-2 text-xl font-semibold capitalize text-[#102A36]">{practitioner?.verificationStatus?.replaceAll("_", " ") || "Draft"}</p>
          <p className="mt-3 text-sm text-[#64748B]">Credentials on file: {practitioner?.credentials.length ?? 0}</p>
        </div>
      </div>
    </DashboardShell>
  );
}
