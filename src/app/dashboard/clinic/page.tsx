import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/sidebar";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();

  const clinics = store.clinics.filter((c) => c.ownerUserId === session.userId);
  const clinicIds = new Set(clinics.map((c) => c.id));
  const resources = store.resources.filter((r) => clinicIds.has(r.clinicId));
  const bookings = store.bookings.filter((b) => clinicIds.has(b.clinicId));
  const opportunities = store.opportunities.filter((o) => clinicIds.has(o.clinicId) && o.status === "open");
  const approvedHours = bookings.filter((b) => b.status === "approved").reduce((sum, b) => {
    return sum + (new Date(b.endAt).getTime() - new Date(b.startAt).getTime()) / 3600000;
  }, 0);
  const availableHours = resources.length * 40;
  const utilization = availableHours ? Math.round((approvedHours / availableHours) * 100) : 0;

  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Overview</h1>
          <p className="mt-1 text-sm text-[#64748B]">Live data from the Clinora demonstration store.</p>
        </div>
        
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[
            ["Available chair hours (weekly capacity estimate)", availableHours],
            ["Booked chair hours (approved)", Math.round(approvedHours)],
            ["Utilization %", utilization],
            ["Pending bookings", bookings.filter((b) => b.status === "requested").length],
            ["Active opportunities", opportunities.length],
            ["Upcoming professional visits", bookings.filter((b) => b.status === "approved").length],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
              <p className="text-sm text-[#64748B]">{String(label)}</p>
              <p className="mt-2 text-3xl font-semibold text-[#102A36]">{Number(value)}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-[#64748B]">Metrics reflect operational activity only. Proposed compensation and unpaid bookings are not shown as collected revenue.</p>

      </div>
    </DashboardShell>
  );
}
