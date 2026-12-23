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
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Complaints And Disputes</h1>
          <p className="mt-1 text-sm text-[#64748B]">Fictional administrative preview. No real cases are stored.</p>
        </div>
        <section className="space-y-3">
          {(store.complaints || []).map((item) => (
            <div key={item.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
              <p className="font-medium text-[#102A36]">{item.subject}</p>
              <p className="text-sm text-[#64748B]">{item.submittedBy} · {item.status}</p>
              <p className="mt-2 text-sm text-[#64748B]">{item.notes}</p>
            </div>
          ))}
        </section>
        <section className="space-y-3">
          {(store.disputes || []).map((item) => (
            <div key={item.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
              <p className="font-medium text-[#102A36]">{item.subject}</p>
              <p className="text-sm text-[#64748B]">{item.status}</p>
              <p className="mt-2 text-sm text-[#64748B]">{item.notes}</p>
            </div>
          ))}
        </section>
      </div>
    </DashboardShell>
  );
}
