import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { formatPKR } from "@/lib/utils";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const clinics = store.clinics.filter((c) => c.ownerUserId === session.userId);
  const clinicIds = new Set(clinics.map((c) => c.id));
  const bookings = store.bookings.filter((b) => clinicIds.has(b.clinicId));
  const completed = bookings.filter((b) => b.status === "completed");
  const settledPayout = (store.deals || [])
    .filter((deal) => clinicIds.has(deal.clinicId) && deal.settlement && deal.recipientUserId === session.userId)
    .reduce((sum, deal) => sum + (deal.settlement?.payoutPaisa || 0), 0) / 100;
  const settledFees = (store.deals || [])
    .filter((deal) => clinicIds.has(deal.clinicId) && deal.settlement)
    .reduce((sum, deal) => sum + (deal.settlement?.platformFeePaisa || 0), 0) / 100;
  const requested = bookings.filter((b) => b.status === "requested");

  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Analytics</h1>
          <p className="mt-1 text-sm text-[#64748B]">Demonstration operational counts. Requested amounts are not collected revenue.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Stat label="Booking records" value={String(bookings.length)} />
          <Stat label="Completed sessions" value={String(completed.length)} />
          <Stat label="Settled payout" value={formatPKR(settledPayout)} />
          <Stat label="Clinova fees earned" value={formatPKR(settledFees)} />
        </div>
        <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
          <h2 className="font-semibold text-[#102A36]">Request Pipeline</h2>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#F3F6F5]">
            <div className="h-3 bg-[#087F78]" style={{ width: `${bookings.length ? (completed.length / bookings.length) * 100 : 0}%` }} />
          </div>
          <p className="mt-3 text-sm text-[#64748B]">{requested.length} requested · {completed.length} completed</p>
        </div>
      </div>
    </DashboardShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
      <p className="text-sm text-[#64748B]">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-[#102A36]">{value}</p>
    </div>
  );
}
