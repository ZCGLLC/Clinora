import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { adminNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();

  return (
    <DashboardShell session={session} title="Administration" items={adminNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Opportunities</h1>
          <p className="mt-1 text-sm text-[#64748B]">Fictional demonstration records for product exploration.</p>
        </div>
        
        <div className="space-y-3">
          {store.opportunities.map((o) => (
            <div key={o.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
              <p className="font-medium text-[#102A36]">{o.title}</p>
              <p className="text-sm text-[#64748B]">{o.status} · {o.specialty}</p>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
