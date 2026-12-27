import Link from "@/components/ui/link";
import { DEAL_STATUS_LABELS, DEMO_MONEY_NOTICE, type DealRecord, type LedgerEntry } from "@/lib/deals/types";
import { formatPkrFromPaisa } from "@/lib/money/settlement";
import { REFUND_STATUS_LABELS, type FinancialSummary } from "@/lib/money/summary";
import { moneyLine } from "@/components/dashboard/engagement-list";
import { WithdrawForm } from "@/components/dashboard/withdraw-form";

function sum(entries: LedgerEntry[], userId: string, bucket: LedgerEntry["bucket"]): number {
  return entries.filter((item) => item.userId === userId && item.bucket === bucket).reduce((total, item) => total + item.amountPaisa, 0);
}

export function PaymentsPanel({
  userId,
  deals,
  visible,
  summaries,
  ledger,
  basePath,
  emptyLabel = "No demonstration transactions yet.",
}: {
  userId: string;
  deals: DealRecord[];
  visible: DealRecord[];
  summaries: Record<string, FinancialSummary>;
  ledger: LedgerEntry[];
  basePath: string;
  emptyLabel?: string;
}) {
  const total = (pick: (deal: DealRecord, summary: FinancialSummary) => number) =>
    deals.reduce((amount, deal) => amount + pick(deal, summaries[deal.id]), 0);
  const cards = [
    ["Awaiting funding", total((deal, s) => (deal.payerUserId === userId && ["awaiting_deposit", "funding_pending"].includes(deal.status) ? s.projected?.depositPaisa || 0 : 0))],
    ["Held", total((_, s) => s.heldPaisa)],
    ["Available", sum(ledger, userId, "available")],
    ["Released", total((deal, s) => (deal.recipientUserId === userId ? s.releasedPaisa : 0))],
    ["Refunded", total((_, s) => s.refundedPaisa)],
    ["Disputed", total((deal, s) => (deal.status === "disputed" ? s.heldPaisa : 0))],
    ["Withdrawn", sum(ledger, userId, "withdrawn")],
  ] as const;

  return (
    <div className="space-y-6">
      <p className="rounded-2xl border border-[#E5EAE9] bg-[#FAFBFA] p-4 text-sm text-[#64748B]">{DEMO_MONEY_NOTICE} Held balances are not spendable and are not earned revenue.</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, amount]) => (
          <div key={label} data-balance={label} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
            <p className="text-sm text-[#64748B]">{label}</p>
            <p className="mt-1 text-xl font-semibold text-[#102A36]">{formatPkrFromPaisa(amount)}</p>
          </div>
        ))}
      </div>
      <WithdrawForm />
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[#102A36]">Transaction History</h2>
        {visible.length === 0 ? <p className="text-sm text-[#64748B]">{emptyLabel}</p> : null}
        {visible.map((deal) => {
          const summary = summaries[deal.id];
          return (
            <Link key={deal.id} data-engagement-id={deal.id} prefetch={false} href={`${basePath}/${deal.id}`} className="block rounded-2xl border border-[#E5EAE9] bg-white p-4 hover:border-[#087F78]">
              <p className="font-medium text-[#102A36]">{deal.kind === "rental" ? "Space rental" : "Visiting assignment"}</p>
              <p className="text-sm text-[#64748B]">
                {DEAL_STATUS_LABELS[deal.status]} · {moneyLine(summary)}
                {summary.refundStatus !== "none" && summary.refundStatus !== "completed" ? ` · ${REFUND_STATUS_LABELS[summary.refundStatus]}` : ""}
              </p>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
