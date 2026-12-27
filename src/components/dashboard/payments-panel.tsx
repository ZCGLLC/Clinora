import Link from "next/link";
import { DEAL_STATUS_LABELS, DEMO_MONEY_NOTICE, type DealRecord, type LedgerEntry } from "@/lib/deals/types";
import { formatPkrFromPaisa } from "@/lib/money/settlement";
import { WithdrawForm } from "@/components/dashboard/withdraw-form";

function sum(entries: LedgerEntry[], userId: string, bucket: LedgerEntry["bucket"]): number {
  return entries.filter((item) => item.userId === userId && item.bucket === bucket).reduce((total, item) => total + item.amountPaisa, 0);
}

export function PaymentsPanel({
  userId,
  deals,
  ledger,
  basePath,
}: {
  userId: string;
  deals: DealRecord[];
  ledger: LedgerEntry[];
  basePath: string;
}) {
  const mine = deals.filter((deal) => deal.payerUserId === userId || deal.recipientUserId === userId);
  const awaiting = mine.filter((deal) => deal.payerUserId === userId && ["awaiting_deposit", "funding_pending"].includes(deal.status));
  const held = mine
    .filter((deal) => ["funded", "in_progress", "completion_requested", "disputed"].includes(deal.status))
    .reduce((total, deal) => total + (deal.quote?.depositPaisa || 0), 0);
  const refunded = mine.reduce((total, deal) => {
    if (deal.status === "refunded") return total + (deal.settlement?.refundPaisa ?? deal.quote?.depositPaisa ?? 0);
    if (deal.status === "partially_settled") return total + (deal.settlement?.refundPaisa ?? 0);
    return total;
  }, 0);
  const disputed = mine
    .filter((deal) => deal.status === "disputed")
    .reduce((total, deal) => total + (deal.quote?.depositPaisa || 0), 0);
  const cards = [
    ["Awaiting funding", awaiting.reduce((total, deal) => total + (deal.quote?.depositPaisa || 0), 0)],
    ["Held", held],
    ["Available", sum(ledger, userId, "available")],
    ["Released", sum(ledger, userId, "released")],
    ["Refunded", refunded],
    ["Disputed", disputed],
    ["Withdrawn", sum(ledger, userId, "withdrawn")],
  ] as const;

  return (
    <div className="space-y-6">
      <p className="rounded-2xl border border-[#E5EAE9] bg-[#FAFBFA] p-4 text-sm text-[#64748B]">{DEMO_MONEY_NOTICE} Held balances are not spendable and are not earned revenue.</p>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, amount]) => (
          <div key={label} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
            <p className="text-sm text-[#64748B]">{label}</p>
            <p className="mt-1 text-xl font-semibold text-[#102A36]">{formatPkrFromPaisa(amount)}</p>
          </div>
        ))}
      </div>
      <WithdrawForm />
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[#102A36]">Transaction History</h2>
        {mine.length === 0 ? <p className="text-sm text-[#64748B]">No demonstration transactions yet.</p> : null}
        {mine.map((deal) => (
          <Link key={deal.id} href={`${basePath}/${deal.id}`} className="block rounded-2xl border border-[#E5EAE9] bg-white p-4 hover:border-[#087F78]">
            <p className="font-medium text-[#102A36]">{deal.kind === "rental" ? "Space rental" : "Visiting assignment"}</p>
            <p className="text-sm text-[#64748B]">
              {DEAL_STATUS_LABELS[deal.status]}
              {deal.settlement
                ? ` · Returned ${formatPkrFromPaisa(deal.settlement.refundPaisa)} · Paid out ${formatPkrFromPaisa(deal.settlement.payoutPaisa)} · Fees ${formatPkrFromPaisa(deal.settlement.platformFeePaisa)}`
                : deal.quote
                  ? ` · Deposit ${formatPkrFromPaisa(deal.quote.depositPaisa)} · Payout ${formatPkrFromPaisa(deal.quote.payoutPaisa)}`
                  : ""}
            </p>
          </Link>
        ))}
      </section>
    </div>
  );
}
