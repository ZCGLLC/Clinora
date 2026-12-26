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
import { DEMO_MONEY_NOTICE, type DealRecord } from "@/lib/deals/types";
import { Button } from "@/components/ui/button";

export function DealActions({ deal, userId }: { deal: DealRecord; userId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState(false);
  const payer = deal.payerUserId === userId;

  async function run(action: Promise<{ success: boolean; error?: string }>) {
    const result = await action;
    setMessage(result.success ? "Demonstration record updated." : result.error || "The action could not be completed.");
    if (result.success) setConfirm(false);
    router.refresh();
  }

  return (
    <div className="space-y-3 rounded-2xl border border-[#E5EAE9] bg-white p-4">
      <p className="text-sm text-[#64748B]">{DEMO_MONEY_NOTICE}</p>
      {deal.quote ? (
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div><dt className="text-[#64748B]">Agreed base</dt><dd>{formatPkrFromPaisa(deal.quote.basePaisa)}</dd></div>
          <div><dt className="text-[#64748B]">Payer fee</dt><dd>{formatPkrFromPaisa(deal.quote.payerFeePaisa)}</dd></div>
          <div><dt className="text-[#64748B]">Deposit required</dt><dd>{formatPkrFromPaisa(deal.quote.depositPaisa)}</dd></div>
          <div><dt className="text-[#64748B]">Recipient fee</dt><dd>{formatPkrFromPaisa(deal.quote.recipientFeePaisa)}</dd></div>
          <div><dt className="text-[#64748B]">Net payout</dt><dd>{formatPkrFromPaisa(deal.quote.payoutPaisa)}</dd></div>
          <div><dt className="text-[#64748B]">Clinova fees on release</dt><dd>{formatPkrFromPaisa(deal.quote.platformFeePaisa)}</dd></div>
        </dl>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {payer && ["awaiting_deposit", "funding_pending"].includes(deal.status) ? (
          <Button type="button" onClick={() => setConfirm(true)}>Fund demonstration deposit</Button>
        ) : null}
        {["funded", "in_progress"].includes(deal.status) ? (
          <Button type="button" variant="outline" onClick={() => run(startDealAction(deal.id))}>Start session</Button>
        ) : null}
        {deal.recipientUserId === userId && ["funded", "in_progress"].includes(deal.status) ? (
          <Button type="button" onClick={() => run(requestCompletionAction(deal.id, "Demonstration session completed. No patient information included."))}>Request completion</Button>
        ) : null}
        {payer && deal.status === "completion_requested" ? (
          <Button type="button" onClick={() => run(releaseDealAction(deal.id, `release:${deal.id}`))}>Approve release</Button>
        ) : null}
        {!deal.settled ? (
          <Button type="button" variant="outline" onClick={() => run(cancelDealAction(deal.id, ["funded", "in_progress", "completion_requested"].includes(deal.status), `cancel:${deal.id}`))}>
            {["funded", "in_progress", "completion_requested"].includes(deal.status) ? "Cancel and refund deposit" : "Withdraw before funding"}
          </Button>
        ) : null}
        {["funded", "in_progress", "completion_requested", "disputed"].includes(deal.status) ? (
          <Button type="button" variant="ghost" onClick={() => run(disputeDealAction(deal.id, "Demonstration dispute opened from the transaction."))}>Open dispute</Button>
        ) : null}
      </div>
      {deal.autoReleaseAt ? <p className="text-sm text-[#64748B]">Demo auto-release deadline: {deal.autoReleaseAt}</p> : null}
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
