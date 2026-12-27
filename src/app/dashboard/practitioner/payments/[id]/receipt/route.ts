import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { formatPkrFromPaisa } from "@/lib/money/settlement";
import { DEMO_MONEY_NOTICE } from "@/lib/deals/types";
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
  const quote = deal.quote;
  const body = [
    "Clinova demonstration receipt",
    DEMO_MONEY_NOTICE,
    `Transaction: ${deal.id}`,
    `Status: ${deal.status}`,
    `Updated: ${formatDateTime(deal.updatedAt)}`,
    deal.settlement ? `Returned deposit: ${formatPkrFromPaisa(deal.settlement.refundPaisa)}` : "",
    deal.settlement ? "Still held: Rs 0" : "",
    deal.settlement ? `Paid to the recipient: ${formatPkrFromPaisa(deal.settlement.payoutPaisa)}` : quote ? `Projected payout: ${formatPkrFromPaisa(quote.payoutPaisa)}` : "",
    deal.settlement ? `Clinova fees earned: ${formatPkrFromPaisa(deal.settlement.platformFeePaisa)}` : quote ? `Projected Clinova fees: ${formatPkrFromPaisa(quote.platformFeePaisa)}` : "",
    quote && !deal.settlement ? `Agreed base: ${formatPkrFromPaisa(quote.basePaisa)}` : "",
    quote && !deal.settlement ? `Payer fee: ${formatPkrFromPaisa(quote.payerFeePaisa)}` : "",
    quote && !deal.settlement ? `Deposit: ${formatPkrFromPaisa(quote.depositPaisa)}` : "",
    quote && !deal.settlement ? `Recipient fee: ${formatPkrFromPaisa(quote.recipientFeePaisa)}` : "",
    deal.settlement && quote ? "Original agreed terms" : "",
    deal.settlement && quote ? `Agreed base: ${formatPkrFromPaisa(quote.basePaisa)}` : "",
    deal.settlement && quote ? `Projected payout: ${formatPkrFromPaisa(quote.payoutPaisa)}` : "",
    deal.settlement && quote ? `Projected Clinova fees: ${formatPkrFromPaisa(quote.platformFeePaisa)}` : "",
    `Fee policy: ${quote?.feePolicyVersion || "none"}`,
  ].filter(Boolean).join("\n");
  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "content-disposition": `attachment; filename="clinova-demo-receipt-${deal.id}.txt"`,
    },
  });
}
