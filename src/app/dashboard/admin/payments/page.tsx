import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { AdminDisputes } from "@/components/dashboard/admin-disputes";
import { adminNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { formatPkrFromPaisa } from "@/lib/money/settlement";
import { financialSummary } from "@/lib/money/summary";
import { moneyLine } from "@/components/dashboard/engagement-list";
import { DEAL_STATUS_LABELS, DEMO_MONEY_NOTICE } from "@/lib/deals/types";
import { formatDateTime, formatEventLabel } from "@/lib/utils";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const rows = (store.deals || []).map((deal) => ({ deal, summary: financialSummary(deal, store.ledger, store.dealEvents) })).filter((row) => row.summary.funded);
  const fees = rows.reduce((sum, row) => sum + row.summary.earnedFeesPaisa, 0);
  const held = rows.reduce((sum, row) => sum + row.summary.heldPaisa, 0);
  const refunded = rows.reduce((sum, row) => sum + row.summary.refundedPaisa, 0);
  const released = rows.reduce((sum, row) => sum + row.summary.releasedPaisa, 0);
  return (
    <DashboardShell session={session} title="Administration" items={adminNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#102A36]">Payments And Disputes</h1>
          <p className="mt-1 text-sm text-[#64748B]">{DEMO_MONEY_NOTICE}</p>
        </div>
        <p className="rounded-2xl border border-[#E5EAE9] bg-white p-4 text-sm">Earned demonstration fees: {formatPkrFromPaisa(fees)} · Held: {formatPkrFromPaisa(held)} · Refunded: {formatPkrFromPaisa(refunded)} · Released: {formatPkrFromPaisa(released)}</p>
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[#102A36]">Demonstration Ledger</h2>
          {rows.length === 0 ? <p className="text-sm text-[#64748B]">No funded transactions yet.</p> : null}
          {rows.map(({ deal, summary }) => (
            <div key={deal.id} data-engagement-id={deal.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4 text-sm">
              <p className="font-medium text-[#102A36]">{deal.kind === "rental" ? "Space rental" : "Visiting assignment"} · {DEAL_STATUS_LABELS[deal.status]}</p>
              <p className="text-[#64748B]">{moneyLine(summary)} · Held {formatPkrFromPaisa(summary.heldPaisa)}</p>
            </div>
          ))}
        </section>
        <AdminDisputes deals={store.deals || []} />
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[#102A36]">Fictional Dispute Records</h2>
          {(store.disputes || []).length === 0 ? <p className="text-sm text-[#64748B]">No fictional dispute records.</p> : null}
          {(store.disputes || []).map((item) => (
            <div key={item.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
              <p className="font-medium text-[#102A36]">{item.subject}</p>
              <p className="text-sm text-[#64748B]">{item.status} · demonstration record, separate from a funded deal dispute</p>
              <p className="mt-2 text-sm text-[#64748B]">{item.notes}</p>
            </div>
          ))}
        </section>
        <ul className="space-y-2 text-sm text-[#64748B]">
          {(store.dealEvents || []).slice(-12).map((event) => (
            <li key={event.id}>{formatDateTime(event.createdAt)} · {formatEventLabel(event.action)} · {event.reason}</li>
          ))}
        </ul>
      </div>
    </DashboardShell>
  );
}
