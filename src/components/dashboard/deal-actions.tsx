"use client";

import { useRef, useState } from "react";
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
import { financialSummary, REFUND_STATUS_LABELS, type FinancialSummary } from "@/lib/money/summary";
import { guardedWrite, newOperationKey, resilientRead } from "@/lib/network/resilience";
import { formatDateTime } from "@/lib/utils";
import { cancellationId, DEMO_MONEY_NOTICE, type DealRecord } from "@/lib/deals/types";
import { Button } from "@/components/ui/button";

type Result = { success: boolean; error?: string; id?: string };
type Decision = "request" | "approve" | "decline" | "withdraw";

const CANCELLATION_DONE: Record<Decision, string> = {
  request: "Cancellation request sent. The deposit stays held until the other party responds.",
  approve: "Cancellation approved. The deposit was refunded.",
  decline: "Cancellation declined. The engagement continues.",
  withdraw: "Cancellation request withdrawn. The engagement continues.",
};

function checkOperation(key: string) {
  return resilientRead<{ saved: boolean; id?: string }>(`/api/operations?key=${encodeURIComponent(key)}`);
}

export function DealActions({ deal, userId, summary: provided }: { deal: DealRecord; userId: string; summary?: FinancialSummary }) {
  const router = useRouter();
  const summary = provided ?? financialSummary(deal);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [refundConfirm, setRefundConfirm] = useState(false);
  const lock = useRef(false);
  const keys = useRef(new Map<string, string>());
  const payer = deal.payerUserId === userId;
  const funded = ["funded", "in_progress", "completion_requested"].includes(deal.status);
  const unfunded = ["proposed", "agreed", "awaiting_deposit", "funding_pending"].includes(deal.status);
  const pending = funded && deal.cancellation?.status === "pending" ? deal.cancellation : null;
  const pendingId = pending ? cancellationId(deal, pending) : undefined;
  const history = deal.cancellationHistory ?? (deal.cancellation ? [deal.cancellation] : []);

  function keyFor(intent: string) {
    let key = keys.current.get(intent);
    if (!key) {
      key = newOperationKey(`${intent}:${deal.id}`);
      keys.current.set(intent, key);
    }
    return key;
  }

  async function run(action: () => Promise<Result>, done: string, options: { intent?: string; expectedId?: string; requireId?: boolean } = {}) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    setFailed(false);
    const key = options.intent ? keyFor(options.intent) : undefined;
    const outcome = await guardedWrite(action, key ? () => checkOperation(key) : () => Promise.reject(new Error("unknown")));
    lock.current = false;
    setBusy(false);
    const finish = (text: string, isError: boolean) => {
      setMessage(text);
      setFailed(isError);
    };
    if (outcome.kind === "done" || outcome.kind === "saved") {
      const result: Result = outcome.kind === "done" ? outcome.result : { success: true, id: outcome.id };
      if (options.intent) keys.current.delete(options.intent);
      const confirmed = result.success && (!options.requireId || Boolean(result.id)) && (!options.expectedId || result.id === options.expectedId);
      if (confirmed) {
        finish(done, false);
        setConfirm(false);
        setRefundConfirm(false);
      } else {
        finish(result.error || "The change could not be confirmed. Reload the transaction to see its current state.", true);
      }
      router.refresh();
      return;
    }
    if (outcome.kind === "not_saved") {
      finish("The change was not saved. Check your connection and try again.", true);
      return;
    }
    finish("We could not confirm whether this change was saved. Reload the transaction before trying again.", true);
  }

  function cancel(decision: Decision) {
    const intent = `cancel-${decision}:${pendingId ?? "new"}`;
    const key = keyFor(intent);
    return run(
      () => cancelDealAction(deal.id, decision === "approve", key, decision, decision === "request" ? undefined : pendingId),
      CANCELLATION_DONE[decision],
      { intent, requireId: true, expectedId: decision === "request" ? undefined : pendingId },
    );
  }

  function fund(outcome: "succeeded" | "failed" | "pending" | "cancelled") {
    const intent = `fund-${outcome}`;
    const idempotencyKey = keyFor(intent);
    const done = outcome === "succeeded" ? "Demonstration deposit held. The engagement is confirmed." : "The payment did not complete. No deposit is held.";
    return run(() => fundDealAction({ dealId: deal.id, amountPaisa: deal.quote!.depositPaisa, outcome, idempotencyKey }), done, { intent });
  }

  return (
    <div className="space-y-3 rounded-2xl border border-[#E5EAE9] bg-white p-4" aria-busy={busy}>
      <p className="text-sm text-[#64748B]">{DEMO_MONEY_NOTICE}</p>
      {pending && deal.quote ? (
        <div data-cancellation-id={pendingId} className="rounded-xl bg-[#FAFBFA] p-3 text-sm text-[#102A36]">
          <p className="font-medium">Cancellation pending</p>
          <p className="mt-1">Held amount {formatPkrFromPaisa(summary.heldPaisa)}. Proposed refund {formatPkrFromPaisa(deal.quote.depositPaisa)}. {pending.requestedBy === userId ? "The other party must approve or decline." : "You can approve or decline this request."}</p>
          <p className="mt-1 text-[#64748B]">The slot stays reserved. Starting, completing, and releasing payment are paused while this request is open.</p>
        </div>
      ) : null}
      {summary.funded ? (
        <dl className="grid gap-2 text-sm sm:grid-cols-2" data-financial-summary>
          {([
            ["refunded", "Returned deposit", summary.refundedPaisa],
            ["held", "Still held", summary.heldPaisa],
            ["released", `Paid to the ${summary.recipientLabel}`, summary.releasedPaisa],
            ["fees", "Clinova fees earned", summary.earnedFeesPaisa],
          ] as const).map(([name, label, amount]) => (
            <div key={name} data-amount={name}>
              <dt className="text-[#64748B]">{label}</dt>
              <dd>{formatPkrFromPaisa(amount)}</dd>
            </div>
          ))}
          {summary.refundStatus !== "none" ? (
            <div data-refund-status={summary.refundStatus}>
              <dt className="text-[#64748B]">Refund status</dt>
              <dd>{REFUND_STATUS_LABELS[summary.refundStatus]}{summary.refundAt ? ` · ${formatDateTime(summary.refundAt)}` : ""}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}
      {deal.quote && summary.settled ? (
        <details className="text-sm text-[#64748B]">
          <summary className="cursor-pointer">Original agreed terms</summary>
          <p className="mt-2">Base {formatPkrFromPaisa(deal.quote.basePaisa)}. Deposit {formatPkrFromPaisa(deal.quote.depositPaisa)}. Projected payout {formatPkrFromPaisa(deal.quote.payoutPaisa)}. Projected fees {formatPkrFromPaisa(deal.quote.platformFeePaisa)}.</p>
        </details>
      ) : deal.quote ? (
        <dl className="grid gap-2 text-sm sm:grid-cols-2">
          <div><dt className="text-[#64748B]">Agreed base</dt><dd>{formatPkrFromPaisa(deal.quote.basePaisa)}</dd></div>
          <div><dt className="text-[#64748B]">Payer fee</dt><dd>{formatPkrFromPaisa(deal.quote.payerFeePaisa)}</dd></div>
          <div><dt className="text-[#64748B]">{summary.funded ? "Deposit paid" : "Deposit required"}</dt><dd>{formatPkrFromPaisa(deal.quote.depositPaisa)}</dd></div>
          <div><dt className="text-[#64748B]">Recipient fee</dt><dd>{formatPkrFromPaisa(deal.quote.recipientFeePaisa)}</dd></div>
          <div><dt className="text-[#64748B]">Net payout</dt><dd>{formatPkrFromPaisa(deal.quote.payoutPaisa)}</dd></div>
          <div><dt className="text-[#64748B]">Clinova fees on release</dt><dd>{formatPkrFromPaisa(deal.quote.platformFeePaisa)}</dd></div>
        </dl>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {payer && ["awaiting_deposit", "funding_pending"].includes(deal.status) ? (
          <Button type="button" disabled={busy} onClick={() => setConfirm(true)}>Fund demonstration deposit</Button>
        ) : null}
        {deal.status === "funded" && !pending ? (
          <Button type="button" variant="outline" disabled={busy} onClick={() => run(() => startDealAction(deal.id), "Session started.")}>Start session</Button>
        ) : null}
        {deal.recipientUserId === userId && deal.status === "in_progress" && !pending ? (
          <Button type="button" disabled={busy} onClick={() => run(() => requestCompletionAction(deal.id, "Demonstration session completed. No patient information included."), "Completion requested.")}>Request completion</Button>
        ) : null}
        {payer && deal.status === "completion_requested" && !pending ? (
          <Button type="button" disabled={busy} onClick={() => run(() => releaseDealAction(deal.id, keyFor("release")), "Payment released.", { intent: "release" })}>Approve release</Button>
        ) : null}
        {funded && !pending ? (
          <Button type="button" variant="outline" disabled={busy} onClick={() => setRefundConfirm(true)}>Request cancellation</Button>
        ) : null}
        {unfunded ? (
          <Button type="button" variant="outline" disabled={busy} onClick={() => run(() => cancelDealAction(deal.id, false, keyFor("cancel")), "Withdrawn before funding. No charge was made.", { intent: "cancel", requireId: true })}>Withdraw before funding</Button>
        ) : null}
        {pending && pending.requestedBy === userId ? (
          <Button type="button" variant="outline" disabled={busy} onClick={() => cancel("withdraw")}>Withdraw cancellation request</Button>
        ) : null}
        {pending && pending.requestedBy !== userId ? (
          <>
            <Button type="button" disabled={busy} onClick={() => cancel("approve")}>Approve full refund</Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => cancel("decline")}>Decline cancellation</Button>
          </>
        ) : null}
        {funded ? (
          <Button type="button" variant="ghost" disabled={busy} onClick={() => run(() => disputeDealAction(deal.id, "Demonstration dispute opened from the transaction."), "Dispute opened. The deposit is frozen.")}>Open dispute</Button>
        ) : null}
      </div>
      {["awaiting_deposit", "funding_pending"].includes(deal.status) ? (
        <p className="text-sm text-[#64748B]">Funding deadline: {deal.fundingDeadlineAt ? formatDateTime(deal.fundingDeadlineAt) : "Not set"}. The hold is released if the deposit is not completed by then.</p>
      ) : null}
      {deal.status === "disputed" ? <p className="text-sm text-[#64748B]">A dispute is open. The deposit stays held until an administrator resolves it.</p> : null}
      {deal.autoReleaseAt && deal.status === "completion_requested" && !pending ? <p className="text-sm text-[#64748B]">Demo auto-release deadline: {formatDateTime(deal.autoReleaseAt)}</p> : null}
      {refundConfirm && deal.quote && funded && !pending ? (
        <div className="rounded-xl bg-[#FAFBFA] p-3 text-sm">
          <p>Requesting a full cancellation keeps the deposit of {formatPkrFromPaisa(deal.quote.depositPaisa)} held until the other party approves. If approved, the recipient payout is Rs 0 and Clinova earns no fee.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button type="button" disabled={busy} onClick={() => cancel("request")}>Send cancellation request</Button>
            <Button type="button" variant="ghost" onClick={() => setRefundConfirm(false)}>Keep this engagement</Button>
          </div>
        </div>
      ) : null}
      {confirm && deal.quote && ["awaiting_deposit", "funding_pending"].includes(deal.status) ? (
        <div className="rounded-xl bg-[#FAFBFA] p-3 text-sm">
          <p>Confirm the simulated checkout for {formatPkrFromPaisa(deal.quote.depositPaisa)}. No card details are collected.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button type="button" disabled={busy} onClick={() => fund("succeeded")}>Confirm successful payment</Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => fund("failed")}>Simulate failure</Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => fund("pending")}>Simulate pending</Button>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => fund("cancelled")}>Simulate cancelled payment</Button>
            <Button type="button" variant="ghost" onClick={() => setConfirm(false)}>Cancel checkout</Button>
          </div>
        </div>
      ) : null}
      {message ? (
        <div role={failed ? "alert" : "status"} className={`text-sm ${failed ? "text-[#B42318]" : "text-[#64748B]"}`}>
          <p>{message}</p>
          {failed ? <Button type="button" variant="outline" className="mt-2" onClick={() => window.location.reload()}>Reload transaction</Button> : null}
        </div>
      ) : null}
      {history.length ? (
        <details className="text-sm text-[#64748B]" data-cancellation-history>
          <summary className="cursor-pointer">Cancellation requests ({history.length})</summary>
          <ul className="mt-2 space-y-1">
            {history.map((item) => (
              <li key={cancellationId(deal, item)}>
                {formatDateTime(item.requestedAt)} · {item.requestedBy === userId ? "You" : "The other party"} · {item.status}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
