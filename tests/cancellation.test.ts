import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("next/headers", async () => (await import("./support/mocks")).nextHeaders);
vi.mock("next/cache", async () => (await import("./support/mocks")).nextCache);
vi.mock("next/navigation", async () => (await import("./support/mocks")).nextNavigation);
import { closeDisposableDatabase, readStore, setClock, slot, useDisposableDatabase, type Browser } from "./support/harness";
import { agreeAssignment, agreeRental, deal, fund, funded, world, type World } from "./support/scenario";
import { renderPage } from "./support/render";
import { cancelDealAction, releaseDealAction, requestCompletionAction, startDealAction } from "@/lib/actions/deals";
import { createBookingRequest, respondToBooking } from "@/lib/actions/marketplace";
import { financialSummary } from "@/lib/money/summary";
import { chairUtilization, engagementView } from "@/lib/dashboard/counts";
import { availableBalance } from "@/lib/deals/engine";
import { GET as operationStatus } from "@/app/api/operations/route";

beforeAll(useDisposableDatabase);
afterAll(closeDisposableDatabase);

type Decision = "request" | "approve" | "decline" | "withdraw";
let counter = 0;
const key = () => `op-${++counter}`;
const cancel = (who: Browser, id: string, decision: Decision, requestId?: string, operationKey = key()) =>
  who.run(() => cancelDealAction(id, decision === "approve", operationKey, decision, requestId));

async function summary(id: string) {
  const store = await readStore();
  return financialSummary(store.deals!.find((item) => item.id === id)!, store.ledger, store.dealEvents);
}

async function counts(id: string) {
  const store = await readStore();
  const current = store.deals!.find((item) => item.id === id)!;
  return {
    events: store.dealEvents!.filter((item) => item.dealId === id).length,
    messages: store.messages.filter((item) => item.conversationId === current.conversationId).length,
    notifications: store.notifications.length,
  };
}

const transaction = (w: World, role: "clinic" | "practitioner", id: string) =>
  renderPage(w[role], role === "clinic" ? import("@/app/dashboard/clinic/payments/[id]/page") : import("@/app/dashboard/practitioner/payments/[id]/page"), {}, { id });

describe("shared scenario", () => {
  it("funds a four-hour rental only after a successful deposit", async () => {
    const w = await world();
    const agreed = await agreeRental(w);
    expect(agreed.status).toBe("awaiting_deposit");
    expect(agreed.quote).toMatchObject({ basePaisa: 1_600_000, depositPaisa: 1_680_000, payoutPaisa: 1_520_000, platformFeePaisa: 160_000 });
    expect(agreed.payerUserId).toBe("user-prac-1");

    expect((await fund(w, agreed.id, "failed")).success).toBe(false);
    let store = await readStore();
    expect((await summary(agreed.id)).heldPaisa).toBe(0);
    expect(engagementView(store, "clinic", "user-clinic-1", "confirmed")).toHaveLength(0);

    expect((await fund(w, agreed.id)).success).toBe(true);
    expect((await fund(w, agreed.id)).success).toBe(true);
    store = await readStore();
    expect(store.bookings.filter((item) => item.status === "funded").map((item) => item.id)).toEqual([agreed.bookingId]);
    expect(chairUtilization(store, "user-clinic-1").booked).toBe(4);
    expect(await summary(agreed.id)).toMatchObject({ heldPaisa: 1_680_000, earnedFeesPaisa: 0, releasedPaisa: 0 });
    expect(availableBalance(store, "user-clinic-1")).toBe(0);
    for (const role of ["clinic", "practitioner"] as const) expect(await transaction(w, role, agreed.id)).toContain(`data-deal-id="true">${agreed.id}`);
    await expect(renderPage(w.stranger, import("@/app/dashboard/practitioner/payments/[id]/page"), {}, { id: agreed.id })).rejects.toThrow("NOT_FOUND");
  });

  it("has the clinic pay the deposit for a visiting assignment", async () => {
    const w = await world();
    const agreed = await agreeAssignment(w);
    expect(agreed.status).toBe("awaiting_deposit");
    expect(agreed.payerUserId).toBe("user-clinic-1");
    expect(agreed.quote?.depositPaisa).toBe(2_625_000);
    expect((await fund(w, agreed.id)).success).toBe(true);
    expect((await summary(agreed.id)).heldPaisa).toBe(2_625_000);
  });
});

const journeys = (["rental", "assignment"] as const).flatMap((kind) =>
  (["clinic", "practitioner"] as const).map((initiator) => ({ kind, initiator, other: initiator === "clinic" ? ("practitioner" as const) : ("clinic" as const) })),
);

describe("01 cancellation after withdrawal", () => {
  it.each(journeys)("$kind: $initiator withdraws A and sends a distinct B", async ({ kind, initiator, other }) => {
    const w = await world();
    const d = await funded(w, kind);
    const a = await cancel(w[initiator], d.id, "request");
    expect(a.success).toBe(true);
    expect((await cancel(w[initiator], d.id, "withdraw", a.id)).id).toBe(a.id);
    expect((await deal(d.id)).status).toBe("funded");

    const before = await counts(d.id);
    const b = await cancel(w[initiator], d.id, "request");
    expect(b.success).toBe(true);
    expect(b.id).toBeDefined();
    expect(b.id).not.toBe(a.id);
    expect(await counts(d.id)).toEqual({ events: before.events + 1, messages: before.messages + 1, notifications: before.notifications + 1 });

    const saved = await deal(d.id);
    expect(saved.cancellationHistory?.map((item) => [item.id, item.status])).toEqual([[a.id, "withdrawn"], [b.id, "pending"]]);
    const otherView = await transaction(w, other, d.id);
    expect(otherView).toContain(`data-cancellation-id="${b.id}"`);
    expect(otherView).toContain("Approve full refund");
    expect(await transaction(w, initiator, d.id)).toContain("Withdraw cancellation request");

    const stale = await cancel(w[other], d.id, "approve", a.id);
    expect(stale.success).toBe(false);
    expect((await deal(d.id)).cancellation?.status).toBe("pending");

    const approveKey = key();
    const pre = await counts(d.id);
    expect((await cancel(w[other], d.id, "approve", b.id, approveKey)).id).toBe(b.id);
    expect((await cancel(w[other], d.id, "approve", b.id, approveKey)).id).toBe(b.id);
    expect((await cancel(w[other], d.id, "approve", b.id)).success).toBe(false);
    expect(await counts(d.id)).toEqual({ events: pre.events + 1, messages: pre.messages + 1, notifications: pre.notifications + 2 });

    const store = await readStore();
    expect(store.ledger!.filter((item) => item.dealId === d.id && item.bucket === "refunded" && item.userId === d.payerUserId)).toHaveLength(1);
    expect(await summary(d.id)).toMatchObject({ heldPaisa: 0, refundedPaisa: d.quote!.depositPaisa, releasedPaisa: 0, earnedFeesPaisa: 0 });
    if (kind === "rental") {
      expect(store.bookings.find((item) => item.id === d.bookingId)?.status).toBe("cancelled");
      const again = await w.practitioner.run(() => createBookingRequest({ clinicId: "clinic-1", resourceId: "resource-1-1", ...slot(w.date) }));
      expect(again.success).toBe(true);
    } else {
      expect(store.opportunities.find((item) => item.id === d.opportunityId)?.status).toBe("open");
    }
  });

  it.each(journeys)("$kind: $initiator can request again after a decline", async ({ kind, initiator, other }) => {
    const w = await world();
    const d = await funded(w, kind);
    const a = await cancel(w[initiator], d.id, "request");
    expect((await cancel(w[other], d.id, "decline", a.id)).success).toBe(true);
    expect((await deal(d.id)).status).toBe("funded");
    const b = await cancel(w[initiator], d.id, "request");
    expect(b.success).toBe(true);
    expect(b.id).not.toBe(a.id);
  });

  it("keeps one request for duplicate clicks and simultaneous requests", async () => {
    const w = await world();
    const d = await funded(w);
    const same = key();
    const [first, second] = await Promise.all([cancel(w.practitioner, d.id, "request", undefined, same), cancel(w.practitioner, d.id, "request", undefined, same)]);
    expect(first.success && second.success).toBe(true);
    expect(first.id).toBe(second.id);
    expect((await deal(d.id)).cancellationHistory).toHaveLength(1);
    await cancel(w.practitioner, d.id, "withdraw", first.id);
    expect((await cancel(w.practitioner, d.id, "request", undefined, same)).success).toBe(false);

    const results = await Promise.all([cancel(w.practitioner, d.id, "request"), cancel(w.clinic, d.id, "request")]);
    expect(results.filter((item) => item.success)).toHaveLength(1);
    expect((await deal(d.id)).cancellationHistory?.filter((item) => item.status === "pending")).toHaveLength(1);
  });

  it("rejects unauthorized and conflicting actions while pending", async () => {
    const w = await world();
    const d = await funded(w);
    expect((await cancel(w.stranger, d.id, "request")).success).toBe(false);
    const a = await cancel(w.practitioner, d.id, "request");
    expect((await cancel(w.stranger, d.id, "approve", a.id)).success).toBe(false);
    expect((await cancel(w.practitioner, d.id, "approve", a.id)).success).toBe(false);
    expect((await cancel(w.practitioner, d.id, "decline", a.id)).success).toBe(false);
    expect((await cancel(w.clinic, d.id, "withdraw", a.id)).success).toBe(false);
    expect((await cancel(w.clinic, d.id, "approve")).success).toBe(false);
    expect((await w.clinic.run(() => respondToBooking(d.bookingId!, "cancelled"))).success).toBe(false);
    expect((await w.practitioner.run(() => createBookingRequest({ clinicId: "clinic-1", resourceId: "resource-1-1", ...slot(w.date) }))).success).toBe(false);
    expect((await summary(d.id)).heldPaisa).toBe(1_680_000);

    await setClock(d.sessionStartAt);
    expect((await w.clinic.run(() => startDealAction(d.id))).success).toBe(false);
    await cancel(w.practitioner, d.id, "withdraw", a.id);
    expect((await w.clinic.run(() => startDealAction(d.id))).success).toBe(true);
    const b = await cancel(w.clinic, d.id, "request");
    expect((await w.clinic.run(() => requestCompletionAction(d.id, "Done."))).success).toBe(false);
    await cancel(w.practitioner, d.id, "decline", b.id);
    expect((await deal(d.id)).status).toBe("in_progress");
    expect((await w.clinic.run(() => requestCompletionAction(d.id, "Done."))).success).toBe(true);
    const c = await cancel(w.practitioner, d.id, "request");
    expect((await w.practitioner.run(() => releaseDealAction(d.id, key()))).success).toBe(false);
    await cancel(w.practitioner, d.id, "withdraw", c.id);
    expect((await deal(d.id)).status).toBe("completion_requested");
    await setClock(undefined);
  });

  it("reports the saved outcome of an operation only to its owner", async () => {
    const w = await world();
    const d = await funded(w);
    const operationKey = key();
    const a = await cancel(w.practitioner, d.id, "request", undefined, operationKey);
    const lookup = (who: Browser) => who.run(async () => (await operationStatus(new Request(`http://localhost/api/operations?key=${operationKey}`))).json());
    expect(await lookup(w.practitioner)).toEqual({ saved: true, id: a.id });
    expect(await lookup(w.clinic)).toEqual({ saved: false });
  });
});
