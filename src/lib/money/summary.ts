import type { DealEvent, DealRecord, LedgerEntry } from "@/lib/deals/types";
import type { SettlementQuote } from "@/lib/money/settlement";

export type RefundStatus = "none" | "pending" | "processing" | "failed" | "completed";

export type FinancialSummary = {
  dealId: string;
  projected: SettlementQuote | null;
  funded: boolean;
  settled: boolean;
  heldPaisa: number;
  refundedPaisa: number;
  releasedPaisa: number;
  earnedFeesPaisa: number;
  refundStatus: RefundStatus;
  refundAt?: string;
  settledAt?: string;
  recipientLabel: "clinic" | "practitioner";
};

const HELD = ["funded", "in_progress", "completion_requested", "disputed"];
const SETTLED = ["released", "refunded", "partially_settled"];

export function financialSummary(deal: DealRecord, ledger: LedgerEntry[] = [], events: DealEvent[] = []): FinancialSummary {
  const entries = ledger.filter((entry) => entry.dealId === deal.id);
  const total = (bucket: LedgerEntry["bucket"], userId?: string) =>
    entries.filter((entry) => entry.bucket === bucket && (!userId || entry.userId === userId)).reduce((sum, entry) => sum + entry.amountPaisa, 0);
  const quote = deal.quote ?? null;
  const settled = deal.settled && SETTLED.includes(deal.status);
  const funded = Boolean(quote) && (settled || HELD.includes(deal.status));
  const hasLedger = entries.some((entry) => entry.bucket === "held");

  let heldPaisa = 0;
  let refundedPaisa = 0;
  let releasedPaisa = 0;
  let earnedFeesPaisa = 0;
  if (funded && quote) {
    if (hasLedger) {
      heldPaisa = total("held");
      refundedPaisa = total("refunded", deal.payerUserId);
      releasedPaisa = entries
        .filter((entry) => entry.bucket === "available" && entry.userId === deal.recipientUserId && entry.amountPaisa > 0)
        .reduce((sum, entry) => sum + entry.amountPaisa, 0);
      earnedFeesPaisa = total("platform_fees");
    } else if (settled && deal.settlement) {
      refundedPaisa = deal.settlement.refundPaisa;
      releasedPaisa = deal.settlement.payoutPaisa;
      earnedFeesPaisa = deal.settlement.platformFeePaisa;
    } else if (settled && deal.status === "released") {
      releasedPaisa = quote.payoutPaisa;
      earnedFeesPaisa = quote.platformFeePaisa;
    } else {
      heldPaisa = quote.depositPaisa;
    }
  }

  const dealEvents = events.filter((event) => event.dealId === deal.id);
  const lastRefundEvent = [...dealEvents].reverse().find((event) => event.action.startsWith("refund_") || event.action === "refunded");
  let refundStatus: RefundStatus = "none";
  if (lastRefundEvent?.action === "refund_failed") refundStatus = "failed";
  else if (lastRefundEvent?.action === "refund_processing") refundStatus = "processing";
  else if (settled && refundedPaisa > 0) refundStatus = "completed";
  else if (deal.cancellation?.status === "pending") refundStatus = "pending";
  if (refundStatus !== "completed") refundedPaisa = 0;

  const refundEntry = entries.find((entry) => entry.bucket === "refunded" && entry.userId === deal.payerUserId);
  return {
    dealId: deal.id,
    projected: quote,
    funded,
    settled,
    heldPaisa,
    refundedPaisa,
    releasedPaisa,
    earnedFeesPaisa,
    refundStatus,
    refundAt: refundStatus === "completed" ? refundEntry?.createdAt ?? deal.updatedAt : undefined,
    settledAt: settled ? deal.updatedAt : undefined,
    recipientLabel: deal.recipientUserId === deal.clinicOwnerUserId ? "clinic" : "practitioner",
  };
}

export function summariesFor(store: { deals?: DealRecord[]; ledger?: LedgerEntry[]; dealEvents?: DealEvent[] }, deals: DealRecord[]) {
  return Object.fromEntries(deals.map((deal) => [deal.id, financialSummary(deal, store.ledger, store.dealEvents)]));
}

export const REFUND_STATUS_LABELS: Record<RefundStatus, string> = {
  none: "No refund",
  pending: "Refund pending approval",
  processing: "Refund processing",
  failed: "Refund failed",
  completed: "Refund completed",
};
