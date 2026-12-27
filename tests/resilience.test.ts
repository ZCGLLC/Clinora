import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("next/headers", async () => (await import("./support/mocks")).nextHeaders);
vi.mock("next/cache", async () => (await import("./support/mocks")).nextCache);
vi.mock("next/navigation", async () => (await import("./support/mocks")).nextNavigation);
import { closeDisposableDatabase, readStore, slot, useDisposableDatabase, type Browser } from "./support/harness";
import { agreeRental, deal, funded, world } from "./support/scenario";
import { backoffDelay, guardedWrite, parseRetryAfter, readJson, RequestFailure, resilientRead, sharedRead } from "@/lib/network/resilience";
import { GET as operationStatus } from "@/app/api/operations/route";
import { cancelDealAction, fundDealAction } from "@/lib/actions/deals";
import { createBookingRequest, sendMessage } from "@/lib/actions/marketplace";

beforeAll(useDisposableDatabase);
afterAll(closeDisposableDatabase);

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
const html = (status: number, headers: Record<string, string> = {}) =>
  new Response("<html><body>Too many requests</body></html>", { status, headers: { "content-type": "text/html", ...headers } });

function sequence(...replies: Array<Response | Error>) {
  const calls: string[] = [];
  const fetchImpl = (async (url: string) => {
    calls.push(url);
    const reply = replies.shift()!;
    if (reply instanceof Error) throw reply;
    return reply;
  }) as unknown as typeof fetch;
  const waits: number[] = [];
  return { calls, waits, options: { fetchImpl, sleep: async (ms: number) => void waits.push(ms), random: () => 0.5 } };
}

describe("06 transient failures", () => {
  it("waits for Retry-After on a 429", async () => {
    const s = sequence(html(429, { "retry-after": "3" }), json({ ok: 1 }));
    expect(await resilientRead("/x", s.options)).toEqual({ ok: 1 });
    expect(s.waits).toEqual([3000]);
    expect(parseRetryAfter("Sun, 03 Jan 2027 04:00:05 GMT", Date.parse("2027-01-03T04:00:00Z"))).toBe(5000);
  });

  it("backs off with jitter and stops after a bounded number of retries", async () => {
    const s = sequence(json({ error: "slow down" }, 429), html(429), html(429));
    await expect(resilientRead("/x", s.options)).rejects.toMatchObject({ status: 429, message: expect.stringContaining("too many requests") });
    expect(s.calls).toHaveLength(3);
    expect(s.waits).toEqual([375, 750]);
    expect(backoffDelay(0, () => 0)).toBe(250);
    expect(backoffDelay(10, () => 1)).toBe(8000);
  });

  it("does not wait beyond the limit for a long Retry-After", async () => {
    const s = sequence(html(429, { "retry-after": "600" }));
    await expect(resilientRead("/x", s.options)).rejects.toMatchObject({ retryAfterMs: 600000 });
    expect(s.calls).toHaveLength(1);
  });

  it("recovers from 5xx and offline errors and handles HTML responses", async () => {
    const s = sequence(html(503), new TypeError("Failed to fetch"), json({ ok: 2 }));
    expect(await resilientRead("/x", s.options)).toEqual({ ok: 2 });
    await expect(readJson(html(200))).rejects.toBeInstanceOf(RequestFailure);
    await expect(readJson(json({ error: "Sign in required." }, 401))).rejects.toMatchObject({ status: 401, message: "Sign in required." });
    const denied = sequence(json({ error: "no" }, 403));
    await expect(resilientRead("/x", denied.options)).rejects.toMatchObject({ status: 403 });
    expect(denied.calls).toHaveLength(1);
  });

  it("times out slow replies and cancels obsolete reads", async () => {
    const hang = ((_: string, init: RequestInit) => new Promise((_, reject) => init.signal!.addEventListener("abort", () => reject(init.signal!.reason)))) as unknown as typeof fetch;
    await expect(resilientRead("/x", { fetchImpl: hang, timeoutMs: 10, retries: 1, sleep: async () => undefined })).rejects.toMatchObject({ status: 0 });
    const controller = new AbortController();
    const pending = resilientRead("/x", { fetchImpl: hang, signal: controller.signal });
    controller.abort(new Error("left page"));
    await expect(pending).rejects.toThrow("left page");
  });

  it("shares in-flight reads only within one scope", async () => {
    const s = sequence(json({ n: 1 }), json({ n: 2 }));
    const [a, b, c] = await Promise.all([sharedRead("u1", "/y", s.options), sharedRead("u1", "/y", s.options), sharedRead("u2", "/y", s.options)]);
    expect(a).toEqual(b);
    expect(c).toEqual({ n: 2 });
    expect(s.calls).toHaveLength(2);
  });

  const lookup = (who: Browser, key: string) => () =>
    who.run(async () => (await operationStatus(new Request(`http://localhost/api/operations?key=${encodeURIComponent(key)}`))).json());
  async function lostReply<T>(who: Browser, write: () => Promise<T>, key: string) {
    await who.run(write);
    return guardedWrite(() => new Promise<T>(() => undefined), lookup(who, key), 20);
  }

  it("resolves a timed-out payment, cancellation, message, and booking without repeating them", async () => {
    const w = await world();
    const d = await agreeRental(w);
    const pay = () => fundDealAction({ dealId: d.id, amountPaisa: d.quote!.depositPaisa, outcome: "succeeded", idempotencyKey: "pay-1" });
    expect(await lostReply(w.practitioner, pay, "pay-1")).toEqual({ kind: "saved", id: d.id });
    await w.practitioner.run(pay);
    expect((await readStore()).ledger!.filter((item) => item.dealId === d.id && item.bucket === "held")).toHaveLength(1);

    const cancel = () => cancelDealAction(d.id, false, "cancel-1", "request");
    const outcome = await lostReply(w.clinic, cancel, "cancel-1");
    expect(outcome).toEqual({ kind: "saved", id: (await deal(d.id)).cancellation!.id });
    await w.clinic.run(cancel);
    expect((await deal(d.id)).cancellationHistory).toHaveLength(1);

    const send = () => sendMessage({ conversationId: d.conversationId, body: "Running five minutes late.", operationKey: "msg-1" });
    expect((await lostReply(w.practitioner, send, "msg-1")).kind).toBe("saved");
    await w.practitioner.run(send);
    expect((await readStore()).messages.filter((item) => item.body === "Running five minutes late.")).toHaveLength(1);

    const { futureWeekday } = await import("./support/harness");
    const book = () => createBookingRequest({ clinicId: "clinic-1", resourceId: "resource-1-1", ...slot(futureWeekday(undefined, 1)), operationKey: "book-1" });
    const booked = await lostReply(w.practitioner, book, "book-1");
    expect(booked.kind).toBe("saved");
    expect((await w.practitioner.run(book)).id).toBe(booked.kind === "saved" ? booked.id : "");
    expect((await readStore()).bookings).toHaveLength(2);
  });

  it("never reports a failed write as saved", async () => {
    const w = await world();
    const d = await funded(w);
    const failed = () => Promise.reject(new Error("429"));
    expect(await guardedWrite(failed, lookup(w.clinic, "never-sent"))).toEqual({ kind: "not_saved" });
    expect(await guardedWrite(failed, () => Promise.reject(new Error("offline")))).toEqual({ kind: "unknown" });
    expect((await deal(d.id)).cancellation).toBeUndefined();
  });
});
