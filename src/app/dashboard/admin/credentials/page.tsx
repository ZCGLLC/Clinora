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

  return (
    <DashboardShell session={session} title="Administration" items={adminNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Credentials</h1>
          <p className="mt-1 text-sm text-[#64748B]">Live data from the Clinora demonstration store.</p>
        </div>
        
        <div className="space-y-3">
          {store.practitioners.flatMap((p) => p.credentials.map((c) => ({ ...c, owner: p.displayName }))).map((c) => (
            <div key={c.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4 text-sm">
              <p className="font-medium text-[#102A36]">{c.owner}</p>
              <p className="text-[#64748B]">{c.type} · {c.fileName} · private path only</p>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
