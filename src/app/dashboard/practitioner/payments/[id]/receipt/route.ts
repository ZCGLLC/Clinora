import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { formatPkrFromPaisa } from "@/lib/money/settlement";
import { financialSummary, REFUND_STATUS_LABELS } from "@/lib/money/summary";
import { DEAL_STATUS_LABELS, DEMO_MONEY_NOTICE } from "@/lib/deals/types";
import { formatDateTime } from "@/lib/utils";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return new Response("Sign in required", { status: 401 });
  const { id } = await context.params;
  const store = await getDemoStore();
  const deal = store.deals?.find((item) => item.id === id);
  if (!deal || (deal.practitionerUserId !== session.userId && deal.clinicOwnerUserId !== session.userId && !session.roles.includes("admin"))) {
    return new Response("Not found", { status: 404 });
  }
  const summary = financialSummary(deal, store.ledger, store.dealEvents);
  const quote = summary.projected;
  const body = [
    "Clinova demonstration receipt",
    DEMO_MONEY_NOTICE,
    `Transaction: ${deal.id}`,
    `Status: ${DEAL_STATUS_LABELS[deal.status]}`,
    `Updated: ${formatDateTime(deal.updatedAt)}`,
    `Returned deposit: ${formatPkrFromPaisa(summary.refundedPaisa)}`,
    `Still held: ${formatPkrFromPaisa(summary.heldPaisa)}`,
    `Paid to the ${summary.recipientLabel}: ${formatPkrFromPaisa(summary.releasedPaisa)}`,
    `Clinova fees earned: ${formatPkrFromPaisa(summary.earnedFeesPaisa)}`,
    summary.refundStatus !== "none" ? `Refund status: ${REFUND_STATUS_LABELS[summary.refundStatus]}` : "",
    summary.refundAt ? `Refund date: ${formatDateTime(summary.refundAt)}` : "",
    ...(quote
      ? [
          "Original agreed terms",
          `Agreed base: ${formatPkrFromPaisa(quote.basePaisa)}`,
          `Payer fee: ${formatPkrFromPaisa(quote.payerFeePaisa)}`,
          `Deposit: ${formatPkrFromPaisa(quote.depositPaisa)}`,
          `Recipient fee: ${formatPkrFromPaisa(quote.recipientFeePaisa)}`,
          `Projected payout: ${formatPkrFromPaisa(quote.payoutPaisa)}`,
          `Projected Clinova fees: ${formatPkrFromPaisa(quote.platformFeePaisa)}`,
        ]
      : []),
    `Fee policy: ${quote?.feePolicyVersion || "none"}`,
  ].filter(Boolean).join("\n");
  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "content-disposition": `attachment; filename="clinova-demo-receipt-${deal.id}.txt"`,
      "cache-control": "private, no-store",
    },
  });
}
