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
  const bookings = store.bookings.filter((b) => clinicIds.has(b.clinicId));

  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Analytics</h1>
          <p className="mt-1 text-sm text-[#64748B]">Live data from the Clinora demonstration store.</p>
        </div>
        
        <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5 text-sm text-[#64748B]">
          <p>Total booking records: {bookings.length}</p>
          <p className="mt-2">Approved: {bookings.filter((b) => b.status === "approved").length}</p>
          <p className="mt-2">Requested: {bookings.filter((b) => b.status === "requested").length}</p>
          <p className="mt-4 text-xs">These figures are operational counts, not revenue.</p>
        </div>
      </div>
    </DashboardShell>
  );
}
