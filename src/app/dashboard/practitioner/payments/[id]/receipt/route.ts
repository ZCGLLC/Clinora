import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { formatPkrFromPaisa } from "@/lib/money/settlement";
import { DEMO_MONEY_NOTICE } from "@/lib/deals/types";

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
    quote ? `Agreed base: ${formatPkrFromPaisa(quote.basePaisa)}` : "No agreed price yet",
    quote ? `Payer fee: ${formatPkrFromPaisa(quote.payerFeePaisa)}` : "",
    quote ? `Deposit: ${formatPkrFromPaisa(quote.depositPaisa)}` : "",
    quote ? `Recipient fee: ${formatPkrFromPaisa(quote.recipientFeePaisa)}` : "",
    deal.status === "refunded" && quote ? `Refunded: ${formatPkrFromPaisa(deal.settlement?.refundPaisa ?? quote.depositPaisa)}` : "",
    deal.status === "refunded" ? "Net payout: Rs 0" : quote ? `Net payout: ${formatPkrFromPaisa(quote.payoutPaisa)}` : "",
    deal.status === "refunded" ? "Clinova fees: Rs 0" : quote ? `Clinova fees: ${formatPkrFromPaisa(quote.platformFeePaisa)}` : "",
    deal.status === "refunded" && quote ? `Original projected payout: ${formatPkrFromPaisa(quote.payoutPaisa)}` : "",
    deal.status === "refunded" && quote ? `Original Clinova fees: ${formatPkrFromPaisa(quote.platformFeePaisa)}` : "",
    `Fee policy: ${quote?.feePolicyVersion || "none"}`,
  ].filter(Boolean).join("\n");
  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "content-disposition": `attachment; filename="clinova-demo-receipt-${deal.id}.txt"`,
    },
  });
}
