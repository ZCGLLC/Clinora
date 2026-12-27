import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("next/headers", async () => (await import("./support/mocks")).nextHeaders);
vi.mock("next/cache", async () => (await import("./support/mocks")).nextCache);
vi.mock("next/navigation", async () => (await import("./support/mocks")).nextNavigation);
import { Browser, closeDisposableDatabase, fixtureStore, futureWeekday, loadStore, login, readStore, restartDatabase, slot, useDisposableDatabase } from "./support/harness";
import { funded, world } from "./support/scenario";
import { ids, renderPage } from "./support/render";
import { GET as enter } from "@/app/demo/enter/route";
import { GET as restore } from "@/app/demo/restore/route";
import DashboardRootLayout from "@/app/dashboard/layout";
import { logoutAction, resetDemoAction } from "@/lib/auth/actions";
import { getSession } from "@/lib/auth/session";
import { activeStoreId, demoWorkspaceCookie, getDemoStore } from "@/lib/demo/store";
import { createBookingRequest, saveAccountSettings, sendMessage, toggleFavorite } from "@/lib/actions/marketplace";
import { cancelDealAction } from "@/lib/actions/deals";
import { sql } from "@/lib/db";
import type { DemoStore } from "@/types";

beforeAll(useDisposableDatabase);
afterAll(closeDisposableDatabase);

async function visit(browser: Browser, query: string) {
  const response = await browser.run(() => enter(new Request(`http://localhost:3000/demo/enter?${query}`)));
  const location = new URL(response.headers.get("location")!);
  return location.pathname + location.search;
}

function snapshot(store: DemoStore) {
  return {
    deals: store.deals,
    bookings: store.bookings,
    ledger: store.ledger,
    events: store.dealEvents?.length,
    messages: store.messages.map((item) => item.id),
    favorites: store.favorites,
    reviews: store.marketplaceReviews?.length,
    settings: store.users.map((user) => [user.id, user.preferredName, user.notifyByEmail]),
  };
}

async function workspaceCount() {
  return (await sql<{ count: number }>("select count(*)::int as count from demo_store"))[0].count;
}

describe("05 history and account separation", () => {
  it("keeps one demo workspace across clinic, practitioner, and clinic", async () => {
    await loadStore(fixtureStore());
    const visitor = new Browser();
    expect(await visit(visitor, "role=clinic")).toBe("/dashboard/clinic");
    const workspace = visitor.jar.get(demoWorkspaceCookie)!;
    expect(workspace).toMatch(/^demo-/);
    await visitor.run(() => saveAccountSettings({ preferredName: "Demo Owner", notifyByEmail: false }));
    expect(await visit(visitor, "role=practitioner&switch=1")).toBe("/dashboard/practitioner");
    const booking = await visitor.run(() => createBookingRequest({ clinicId: "clinic-1", resourceId: "resource-1-1", ...slot(futureWeekday(undefined, 4)) }));
    expect(booking.error).toBeUndefined();
    const before = snapshot(await readStore(workspace));
    const total = await workspaceCount();

    expect(await visit(visitor, "role=clinic&switch=1")).toBe("/dashboard/clinic");
    expect(await visit(visitor, "role=practitioner&switch=1")).toBe("/dashboard/practitioner");
    expect(await visit(visitor, "role=clinic&switch=1")).toBe("/dashboard/clinic");
    expect(visitor.jar.get(demoWorkspaceCookie)).toBe(workspace);
    expect(await workspaceCount()).toBe(total);
    expect(snapshot(await readStore(workspace))).toEqual(before);

    visitor.jar.delete(demoWorkspaceCookie);
    await expect(visitor.run(() => DashboardRootLayout({ children: null }))).rejects.toThrow("REDIRECT:/demo/restore");
    await visitor.run(() => restore(new Request("http://localhost:3000/demo/restore")));
    expect(visitor.jar.get(demoWorkspaceCookie)).toBe(workspace);
    expect((await visitor.run(getSession))?.userId).toBe("user-clinic-1");

    const other = new Browser();
    await visit(other, "role=clinic");
    const otherWorkspace = other.jar.get(demoWorkspaceCookie)!;
    expect(otherWorkspace).not.toBe(workspace);
    expect((await readStore(otherWorkspace)).bookings.some((item) => item.id === booking.id)).toBe(false);
    expect((await readStore()).bookings.some((item) => item.id === booking.id)).toBe(false);

    await expect(other.run(resetDemoAction)).rejects.toThrow("REDIRECT:/");
    expect(snapshot(await readStore(workspace))).toEqual(before);

    await sql("delete from demo_store where id = $1", [workspace]);
    await expect(visitor.run(() => DashboardRootLayout({ children: null }))).rejects.toThrow("REDIRECT:/login?expired=demo");
    expect(await visit(visitor, "role=practitioner&switch=1")).toBe("/login?expired=demo");
  });

  it("keeps a password-signed-in demo account in its own workspace when switching", async () => {
    const w = await world();
    const d = await funded(w);
    const total = await workspaceCount();
    expect(await visit(w.clinic, "role=practitioner&switch=1")).toBe("/dashboard/practitioner");
    expect(await w.clinic.run(activeStoreId)).toBe("current");
    expect(await workspaceCount()).toBe(total);
    expect(ids(await renderPage(w.clinic, import("@/app/dashboard/practitioner/payments/page")))).toContain(d.id);
    await expect(w.clinic.run(resetDemoAction)).rejects.toThrow("REDIRECT:/dashboard");
    expect((await readStore()).deals!.map((item) => item.id)).toContain(d.id);
  });

  it("persists authenticated accounts through sign-out and restart", async () => {
    const w = await world((store) => {
      for (const user of store.users) if (["user-clinic-1", "user-prac-1", "user-prac-5"].includes(user.id)) user.isDemo = false;
    });
    const d = await funded(w);
    await w.practitioner.run(() => sendMessage({ conversationId: d.conversationId, body: "See you at ten." }));
    await w.practitioner.run(() => toggleFavorite({ entityType: "clinic", entityId: "clinic-2" }));
    await w.clinic.run(() => saveAccountSettings({ preferredName: "Clinic Lead", notifyByEmail: false }));
    const request = await w.practitioner.run(() => cancelDealAction(d.id, false, "p1", "request"));
    await w.clinic.run(() => cancelDealAction(d.id, true, "p2", "approve", request.id));
    const before = snapshot(await readStore());

    await expect(w.clinic.run(logoutAction)).rejects.toThrow("REDIRECT:/");
    await expect(w.practitioner.run(logoutAction)).rejects.toThrow("REDIRECT:/");
    await restartDatabase();
    const clinic = await login("owner@dental7.demo", undefined, w.clinic);
    const practitioner = await login("sara.ahmed@clinova.demo", undefined, w.practitioner);
    expect(snapshot(await readStore())).toEqual(before);

    expect(ids(await renderPage(clinic, import("@/app/dashboard/clinic/payments/page")))).toEqual([d.id]);
    expect(ids(await renderPage(practitioner, import("@/app/dashboard/practitioner/payments/page")))).toEqual([d.id]);
    const strangerEmail = (await readStore()).users.find((user) => user.id === "user-prac-5")!.email;
    const stranger = await login(strangerEmail);
    expect(ids(await renderPage(stranger, import("@/app/dashboard/practitioner/payments/page")))).toEqual([]);
    expect(await renderPage(stranger, import("@/app/dashboard/practitioner/messages/page"), { conversation: d.conversationId })).not.toContain("See you at ten.");
    await expect(renderPage(stranger, import("@/app/dashboard/practitioner/payments/[id]/page"), {}, { id: d.id })).rejects.toThrow("NOT_FOUND");
    expect(await visit(clinic, "role=practitioner&switch=1")).toBe("/dashboard/clinic");
    expect((await clinic.run(getSession))?.userId).toBe("user-clinic-1");
  });

  it("upgrades an older store without discarding history", async () => {
    const w = await world();
    const d = await funded(w);
    const older = (await readStore()) as Partial<DemoStore>;
    older.schemaVersion = 10;
    older.engagements = [];
    older.marketplaceReviews = [];
    delete older.withdrawals;
    delete older.privateFiles;
    delete older.operations;
    older.deals![0].cancellation = { requestedBy: "user-prac-1", requestedAt: "2027-01-03T04:00:00.000Z", previousStatus: "funded", status: "pending" };
    await loadStore(older as DemoStore);
    const upgraded = await w.clinic.run(getDemoStore);
    expect(upgraded.schemaVersion).toBe(12);
    expect(upgraded.deals!.map((item) => item.id)).toEqual([d.id]);
    expect(upgraded.ledger).toEqual(older.ledger);
    expect(upgraded.withdrawals).toEqual([]);
    const legacyId = `cancel-${d.id}-2027-01-03T04:00:00.000Z`;
    expect((await w.practitioner.run(() => cancelDealAction(d.id, false, "legacy-withdraw", "withdraw", legacyId))).id).toBe(legacyId);
    const next = await w.practitioner.run(() => cancelDealAction(d.id, false, "legacy-next", "request"));
    expect((await readStore()).deals![0].cancellationHistory?.map((item) => item.id)).toEqual([legacyId, next.id]);
  });

  it("refuses to replace unreadable records with a fresh seed", async () => {
    await sql("insert into demo_store (id, payload, updated_at) values ('current', '{\"broken\":true}'::jsonb, now()) on conflict (id) do update set payload = excluded.payload");
    await expect(new Browser().run(getDemoStore)).rejects.toThrow("could not be read");
    expect(await readStore()).toEqual({ broken: true });
  });
});
