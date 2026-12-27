import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("next/headers", async () => (await import("./support/mocks")).nextHeaders);
vi.mock("next/cache", async () => (await import("./support/mocks")).nextCache);
vi.mock("next/navigation", async () => (await import("./support/mocks")).nextNavigation);
import { closeDisposableDatabase, login, mutate, readStore, signIn, useDisposableDatabase, type Browser } from "./support/harness";
import { complete, deal, funded, world } from "./support/scenario";
import { amount, card, renderPage } from "./support/render";
import { cancelDealAction, disputeDealAction, releaseDealAction, resolveDisputeAction } from "@/lib/actions/deals";
import { financialSummary } from "@/lib/money/summary";
import { formatPkrFromPaisa } from "@/lib/money/settlement";
import { GET as receipt } from "@/app/dashboard/practitioner/payments/[id]/receipt/route";

beforeAll(useDisposableDatabase);
afterAll(closeDisposableDatabase);

async function summary(id: string) {
  const store = await readStore();
  return financialSummary(store.deals!.find((item) => item.id === id)!, store.ledger, store.dealEvents);
}

async function refund(w: { clinic: Browser; practitioner: Browser }, id: string) {
  const request = await w.practitioner.run(() => cancelDealAction(id, false, `r-${id}`, "request"));
  return w.clinic.run(() => cancelDealAction(id, true, `a-${id}`, "approve", request.id));
}

async function expectBalanced(id: string, refunded: number, released: number, fees: number) {
  const s = await summary(id);
  expect(s).toMatchObject({ settled: true, heldPaisa: 0, refundedPaisa: refunded * 100, releasedPaisa: released * 100, earnedFeesPaisa: fees * 100 });
  expect(s.refundedPaisa + s.releasedPaisa + s.earnedFeesPaisa).toBe(s.projected!.depositPaisa);
}

async function effects() {
  const store = await readStore();
  return { ledger: store.ledger!.length, notifications: store.notifications.length, events: store.dealEvents!.length };
}

describe("04 actual refunds and payouts", () => {
  it("shows a full rental refund consistently on every surface", async () => {
    const w = await world();
    const d = await funded(w);
    const quote = structuredClone(d.quote);
    const request = await w.practitioner.run(() => cancelDealAction(d.id, false, "req", "request"));
    expect(await summary(d.id)).toMatchObject({ refundStatus: "pending", refundedPaisa: 0, heldPaisa: 1_680_000 });
    await w.clinic.run(() => cancelDealAction(d.id, true, "app", "approve", request.id));
    const once = await effects();
    await w.clinic.run(() => cancelDealAction(d.id, true, "app", "approve", request.id));
    expect(await effects()).toEqual(once);
    await expectBalanced(d.id, 16800, 0, 0);
    expect((await deal(d.id)).quote).toEqual(quote);

    const clinic = await login("owner@dental7.demo");
    const practitioner = await login("sara.ahmed@clinova.demo");
    for (const [role, browser] of [["clinic", clinic], ["practitioner", practitioner]] as const) {
      const detail = await renderPage(browser, role === "clinic" ? import("@/app/dashboard/clinic/payments/[id]/page") : import("@/app/dashboard/practitioner/payments/[id]/page"), {}, { id: d.id });
      expect([amount(detail, "refunded"), amount(detail, "held"), amount(detail, "released"), amount(detail, "fees")]).toEqual(["Rs 16,800", "Rs 0", "Rs 0", "Rs 0"]);
      expect(detail).toMatch(/data-refund-status="completed"[\s\S]*Refund completed · \d/);
      expect(detail).toMatch(/<details class="[^"]*"><summary[^>]*>Original agreed terms/);
      expect(detail).not.toMatch(/Start session|Request cancellation|Open dispute|Fund demonstration deposit|Approve release/);
      const list = await renderPage(browser, role === "clinic" ? import("@/app/dashboard/clinic/payments/page") : import("@/app/dashboard/practitioner/payments/page"));
      expect(card(list, "Refunded", "data-balance").value).toBe("Rs 16,800");
      expect(card(list, "Held", "data-balance").value).toBe("Rs 0");
      expect(card(list, "Available", "data-balance").value).toBe("Rs 0");
      expect(list).toContain("Returned Rs 16,800 · Paid out Rs 0 · Fees earned Rs 0");
      const bookings = await renderPage(browser, role === "clinic" ? import("@/app/dashboard/clinic/bookings/page") : import("@/app/dashboard/practitioner/bookings/page"), { state: "cancelled" });
      expect(bookings).toContain("Returned Rs 16,800 · Paid out Rs 0 · Fees earned Rs 0");
      const body = await browser.run(async () => (await receipt(new Request("http://localhost"), { params: Promise.resolve({ id: d.id }) })).text());
      const fields = Object.fromEntries(body.split("\n").filter((line) => line.includes(": ")).map((line) => [line.slice(0, line.indexOf(": ")), line.slice(line.indexOf(": ") + 2)]));
      expect(fields).toMatchObject({ "Returned deposit": "Rs 16,800", "Still held": "Rs 0", "Paid to the clinic": "Rs 0", "Clinova fees earned": "Rs 0", "Refund status": "Refund completed", "Projected payout": "Rs 15,200" });
      expect(fields["Refund date"]).toMatch(/PKT/);
      expect(body.indexOf("Projected payout")).toBeGreaterThan(body.indexOf("Original agreed terms"));
    }
    const analytics = await renderPage(clinic, import("@/app/dashboard/clinic/analytics/page"));
    expect(card(analytics, "Settled payout", "data-stat").value).toBe("Rs 0");
    expect(card(analytics, "Refunded deposits", "data-stat").value).toBe("Rs 16,800");
    const earnings = await renderPage(practitioner, import("@/app/dashboard/practitioner/earnings/page"));
    expect(card(earnings, "Refunded deposits", "data-stat").value).toBe("Rs 16,800");
    const admin = await renderPage(await signIn("user-admin"), import("@/app/dashboard/admin/payments/page"));
    expect(admin).toContain("Earned demonstration fees: Rs 0 · Held: Rs 0 · Refunded: Rs 16,800 · Released: Rs 0");
    const denied = await w.stranger.run(() => receipt(new Request("http://localhost"), { params: Promise.resolve({ id: d.id }) }));
    expect(denied.status).toBe(404);
  });

  it("settles a performed rental once", async () => {
    const w = await world();
    const d = await funded(w);
    await complete(w, d.id);
    const once = await effects();
    expect((await w.practitioner.run(() => releaseDealAction(d.id, `release:${d.id}`))).success).toBe(true);
    expect(await effects()).toEqual(once);
    await expectBalanced(d.id, 0, 15200, 1600);
    const analytics = await renderPage(w.clinic, import("@/app/dashboard/clinic/analytics/page"));
    expect(card(analytics, "Settled payout", "data-stat").value).toBe("Rs 15,200");
    expect(card(analytics, "Clinova fees earned", "data-stat").value).toBe("Rs 1,600");
    expect(card(await renderPage(w.clinic, import("@/app/dashboard/clinic/page")), "Settled rental payouts").value).toBe("Rs 15,200");
  });

  it("settles a performed visiting assignment", async () => {
    const w = await world();
    const d = await funded(w, "assignment");
    await complete(w, d.id);
    await expectBalanced(d.id, 0, 23750, 2500);
    const earnings = await renderPage(w.practitioner, import("@/app/dashboard/practitioner/earnings/page"));
    expect(card(earnings, "Settled payouts", "data-stat").value).toBe("Rs 23,750");
    expect(card(earnings, "Clinova fees earned", "data-stat").value).toBe("Rs 2,500");
  });

  it("partially settles a disputed assignment once", async () => {
    const w = await world();
    const d = await funded(w, "assignment");
    expect((await w.clinic.run(() => disputeDealAction(d.id, "Session ended early."))).success).toBe(true);
    const input = { dealId: d.id, resolution: "partial" as const, earnedRupees: 10000, note: "Partial settlement." };
    expect((await w.clinic.run(() => resolveDisputeAction(input))).success).toBe(false);
    const admin = await signIn("user-admin");
    expect((await admin.run(() => resolveDisputeAction(input))).success).toBe(true);
    const once = await effects();
    await admin.run(() => resolveDisputeAction(input));
    expect(await effects()).toEqual(once);
    await expectBalanced(d.id, 15750, 9500, 1000);
    const detail = await renderPage(w.practitioner, import("@/app/dashboard/practitioner/payments/[id]/page"), {}, { id: d.id });
    expect(amount(detail, "released")).toBe(formatPkrFromPaisa(950_000));
  });

  it("does not count processing or failed refunds as returned", async () => {
    const w = await world();
    const d = await funded(w);
    await refund(w, d.id);
    for (const status of ["processing", "failed"] as const) {
      await mutate((store) => store.dealEvents!.push({ id: `ev-${status}`, dealId: d.id, actorUserId: "system", action: `refund_${status}`, reason: status, createdAt: new Date().toISOString() }));
      expect(await summary(d.id)).toMatchObject({ refundStatus: status, refundedPaisa: 0 });
      const detail = await renderPage(w.practitioner, import("@/app/dashboard/practitioner/payments/[id]/page"), {}, { id: d.id });
      expect(detail).toContain(`data-refund-status="${status}"`);
      expect(amount(detail, "refunded")).toBe("Rs 0");
    }
  });
});
