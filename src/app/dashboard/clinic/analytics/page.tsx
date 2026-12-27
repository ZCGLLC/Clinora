import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { chairUtilization, engagementsFor, engagementView, roleDeals } from "@/lib/dashboard/counts";
import { financialSummary } from "@/lib/money/summary";
import { formatPkrFromPaisa } from "@/lib/money/settlement";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const summaries = roleDeals(store, "clinic", session.userId).map((deal) => ({ deal, summary: financialSummary(deal, store.ledger, store.dealEvents) }));
  const total = (pick: (row: (typeof summaries)[number]) => number) => summaries.reduce((sum, row) => sum + pick(row), 0);
  const all = engagementsFor(store, "clinic", session.userId);
  const completed = engagementView(store, "clinic", session.userId, "completed");
  const requested = engagementView(store, "clinic", session.userId, "requested");
  const utilization = chairUtilization(store, session.userId);

  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Analytics</h1>
          <p className="mt-1 text-sm text-[#64748B]">Demonstration operational counts. Requested amounts are not collected revenue.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <Stat label="Engagement records" value={String(all.length)} />
          <Stat label="Completed engagements" value={String(completed.length)} />
          <Stat label="Settled payout" value={formatPkrFromPaisa(total(({ deal, summary }) => (deal.recipientUserId === session.userId ? summary.releasedPaisa : 0)))} />
          <Stat label="Clinova fees earned" value={formatPkrFromPaisa(total(({ summary }) => summary.earnedFeesPaisa))} />
          <Stat label="Held deposits" value={formatPkrFromPaisa(total(({ summary }) => summary.heldPaisa))} />
          <Stat label="Refunded deposits" value={formatPkrFromPaisa(total(({ summary }) => summary.refundedPaisa))} />
          <Stat label="Chair utilization" value={utilization.percent === null ? "No offered hours" : `${utilization.percent}% (${Math.round(utilization.booked)} of ${utilization.available} hours)`} />
        </div>
        <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
          <h2 className="font-semibold text-[#102A36]">Request Pipeline</h2>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#F3F6F5]">
            <div className="h-3 bg-[#087F78]" style={{ width: `${all.length ? (completed.length / all.length) * 100 : 0}%` }} />
          </div>
          <p className="mt-3 text-sm text-[#64748B]">{requested.length} requested · {completed.length} completed</p>
        </div>
      </div>
    </DashboardShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div data-stat={label} className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
      <p className="text-sm text-[#64748B]">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-[#102A36]">{value}</p>
    </div>
  );
}
