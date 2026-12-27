"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  cancelDealAction,
  disputeDealAction,
  fundDealAction,
  releaseDealAction,
  requestCompletionAction,
  startDealAction,
} from "@/lib/actions/deals";
import { formatPkrFromPaisa } from "@/lib/money/settlement";
import { formatDateTime } from "@/lib/utils";
import { DEMO_MONEY_NOTICE, type DealRecord } from "@/lib/deals/types";
import { Button } from "@/components/ui/button";

export function DealActions({ deal, userId }: { deal: DealRecord; userId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [refundConfirm, setRefundConfirm] = useState(false);
  const payer = deal.payerUserId === userId;
  const funded = ["funded", "in_progress", "completion_requested"].includes(deal.status);
  const cancellationPending = deal.cancellation?.status === "pending";
  const settledView = deal.status === "refunded" || deal.status === "partially_settled" || deal.status === "released";

  async function run(action: Promise<{ success: boolean; error?: string }>) {
    const result = await action;
    setMessage(result.success ? "Demonstration record updated." : result.error || "The action could not be completed.");
    if (result.success) {
      setConfirm(false);
      setRefundConfirm(false);
    }
    router.refresh();
  }

  return (
    <div className="space-y-3 rounded-2xl border border-[#E5EAE9] bg-white p-4">
      <p className="text-sm text-[#64748B]">{DEMO_MONEY_NOTICE}</p>
      {cancellationPending && deal.quote ? (
        <div className="rounded-xl bg-[#FAFBFA] p-3 text-sm text-[#102A36]">
          <p className="font-medium">Cancellation pending</p>
          <p className="mt-1">Held amount {formatPkrFromPaisa(deal.quote.depositPaisa)}. Proposed refund {formatPkrFromPaisa(deal.quote.depositPaisa)}. {deal.cancellation?.requestedBy === userId ? "The other party must approve or decline." : "You can approve or decline this request."}</p>
        </div>
      ) : null}
      {settledView && deal.settlement ? (
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div><dt className="text-[#64748B]">Returned deposit</dt><dd>{formatPkrFromPaisa(deal.settlement.refundPaisa)}</dd></div>
          <div><dt className="text-[#64748B]">Still held</dt><dd>Rs 0</dd></div>
          <div><dt className="text-[#64748B]">Paid to the recipient</dt><dd>{formatPkrFromPaisa(deal.settlement.payoutPaisa)}</dd></div>
          <div><dt className="text-[#64748B]">Clinova fees earned</dt><dd>{formatPkrFromPaisa(deal.settlement.platformFeePaisa)}</dd></div>
        </dl>
      ) : deal.quote ? (
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div><dt className="text-[#64748B]">Agreed base</dt><dd>{formatPkrFromPaisa(deal.quote.basePaisa)}</dd></div>
          <div><dt className="text-[#64748B]">Payer fee</dt><dd>{formatPkrFromPaisa(deal.quote.payerFeePaisa)}</dd></div>
          <div><dt className="text-[#64748B]">Deposit required</dt><dd>{formatPkrFromPaisa(deal.quote.depositPaisa)}</dd></div>
          <div><dt className="text-[#64748B]">Recipient fee</dt><dd>{formatPkrFromPaisa(deal.quote.recipientFeePaisa)}</dd></div>
          <div><dt className="text-[#64748B]">Net payout</dt><dd>{formatPkrFromPaisa(deal.quote.payoutPaisa)}</dd></div>
          <div><dt className="text-[#64748B]">Clinova fees on release</dt><dd>{formatPkrFromPaisa(deal.quote.platformFeePaisa)}</dd></div>
        </dl>
      ) : null}
      {settledView && deal.quote ? (
        <details className="text-sm text-[#64748B]">
          <summary>Original agreed terms</summary>
          <p className="mt-2">Base {formatPkrFromPaisa(deal.quote.basePaisa)}. Projected payout {formatPkrFromPaisa(deal.quote.payoutPaisa)}. Projected fees {formatPkrFromPaisa(deal.quote.platformFeePaisa)}.</p>
        </details>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {payer && ["awaiting_deposit", "funding_pending"].includes(deal.status) ? (
          <Button type="button" onClick={() => setConfirm(true)}>Fund demonstration deposit</Button>
        ) : null}
        {deal.status === "funded" && !cancellationPending ? (
          <Button type="button" variant="outline" onClick={() => run(startDealAction(deal.id))}>Start session</Button>
        ) : null}
        {deal.recipientUserId === userId && deal.status === "in_progress" && !cancellationPending ? (
          <Button type="button" onClick={() => run(requestCompletionAction(deal.id, "Demonstration session completed. No patient information included."))}>Request completion</Button>
        ) : null}
        {payer && deal.status === "completion_requested" && !cancellationPending ? (
          <Button type="button" onClick={() => run(releaseDealAction(deal.id, `release:${deal.id}`))}>Approve release</Button>
        ) : null}
        {!deal.settled && !cancellationPending ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (funded) setRefundConfirm(true);
              else void run(cancelDealAction(deal.id, false, `cancel:${deal.id}`));
            }}
          >
            {funded ? "Request cancellation" : "Withdraw before funding"}
          </Button>
        ) : null}
        {deal.cancellation?.status === "pending" && deal.cancellation.requestedBy === userId ? (
          <Button type="button" variant="outline" onClick={() => run(cancelDealAction(deal.id, false, `cancel-withdraw:${deal.id}:${deal.cancellation?.requestedAt}`, "withdraw"))}>
            Withdraw cancellation request
          </Button>
        ) : null}
        {deal.cancellation?.status === "pending" && deal.cancellation.requestedBy !== userId ? (
          <>
            <Button type="button" onClick={() => run(cancelDealAction(deal.id, true, `cancel-approve:${deal.id}:${deal.cancellation?.requestedAt}`, "approve"))}>
              Approve full refund
            </Button>
            <Button type="button" variant="outline" onClick={() => run(cancelDealAction(deal.id, false, `cancel-decline:${deal.id}:${deal.cancellation?.requestedAt}`, "decline"))}>
              Decline cancellation
            </Button>
          </>
        ) : null}
        {["funded", "in_progress", "completion_requested", "disputed"].includes(deal.status) ? (
          <Button type="button" variant="ghost" onClick={() => run(disputeDealAction(deal.id, "Demonstration dispute opened from the transaction."))}>Open dispute</Button>
        ) : null}
      </div>
      {["awaiting_deposit", "funding_pending"].includes(deal.status) ? (
        <p className="text-sm text-[#64748B]">Funding deadline: {deal.fundingDeadlineAt ? formatDateTime(deal.fundingDeadlineAt) : "Not set"}. The hold is released if the deposit is not completed by then.</p>
      ) : null}
      {deal.cancellation?.status === "pending" ? (
        <p className="text-sm text-[#64748B]">Cancellation is pending. The deposit stays held, and the requester cannot approve it.</p>
      ) : null}
      {deal.status === "refunded" && deal.quote ? (
        <p className="text-sm text-[#102A36]">Refunded {formatPkrFromPaisa(deal.settlement?.refundPaisa ?? deal.quote.depositPaisa)}. Paid to the recipient: Rs 0. Clinova fees earned: Rs 0. Original projected payout {formatPkrFromPaisa(deal.quote.payoutPaisa)} is historical only.</p>
      ) : null}
      {deal.autoReleaseAt ? <p className="text-sm text-[#64748B]">Demo auto-release deadline: {formatDateTime(deal.autoReleaseAt)}</p> : null}
      {refundConfirm && deal.quote && !cancellationPending ? (
        <div className="rounded-xl bg-[#FAFBFA] p-3 text-sm">
          <p>Requesting a full cancellation keeps the deposit of {formatPkrFromPaisa(deal.quote.depositPaisa)} held until the other party approves. If approved, the recipient payout is Rs 0 and Clinova earns no fee.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button type="button" onClick={() => run(cancelDealAction(deal.id, false, `cancel-request:${deal.id}`, "request"))}>Send cancellation request</Button>
            <Button type="button" variant="ghost" onClick={() => setRefundConfirm(false)}>Keep this engagement</Button>
          </div>
        </div>
      ) : null}
      {confirm && deal.quote ? (
        <div className="rounded-xl bg-[#FAFBFA] p-3 text-sm">
          <p>Confirm the simulated checkout for {formatPkrFromPaisa(deal.quote.depositPaisa)}. No card details are collected.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button type="button" onClick={() => run(fundDealAction({ dealId: deal.id, amountPaisa: deal.quote!.depositPaisa, outcome: "succeeded", idempotencyKey: `fund:${deal.id}` }))}>Confirm successful payment</Button>
            <Button type="button" variant="outline" onClick={() => run(fundDealAction({ dealId: deal.id, amountPaisa: deal.quote!.depositPaisa, outcome: "failed", idempotencyKey: `fail:${deal.id}:${Date.now()}` }))}>Simulate failure</Button>
            <Button type="button" variant="outline" onClick={() => run(fundDealAction({ dealId: deal.id, amountPaisa: deal.quote!.depositPaisa, outcome: "pending", idempotencyKey: `pending:${deal.id}:${Date.now()}` }))}>Simulate pending</Button>
            <Button type="button" variant="ghost" onClick={() => run(fundDealAction({ dealId: deal.id, amountPaisa: deal.quote!.depositPaisa, outcome: "cancelled", idempotencyKey: `cancel-pay:${deal.id}:${Date.now()}` }))}>Simulate cancelled payment</Button>
            <Button type="button" variant="ghost" onClick={() => setConfirm(false)}>Cancel checkout</Button>
          </div>
        </div>
      ) : null}
      {message ? <p className="text-sm text-[#64748B]">{message}</p> : null}
    </div>
  );
}
