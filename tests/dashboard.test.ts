import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("next/headers", async () => (await import("./support/mocks")).nextHeaders);
vi.mock("next/cache", async () => (await import("./support/mocks")).nextCache);
vi.mock("next/navigation", async () => (await import("./support/mocks")).nextNavigation);
import { closeDisposableDatabase, fixtureStore, futureWeekday, mutate, readStore, slot, useDisposableDatabase, type Browser } from "./support/harness";
import { agreeRental, funded, requestRental, world, type World } from "./support/scenario";
import { card, ids, renderPage } from "./support/render";
import { createOpportunity } from "@/lib/actions/marketplace";
import { cancelDealAction } from "@/lib/actions/deals";
import { chairUtilization, engagementView, utilizationPercent } from "@/lib/dashboard/counts";
import { quoteSettlement } from "@/lib/money/settlement";
import type { DemoStore } from "@/types";

beforeAll(useDisposableDatabase);
afterAll(closeDisposableDatabase);

const pages = import.meta.glob("/src/app/dashboard/**/page.tsx");

async function open(browser: Browser, href: string) {
  const url = new URL(href, "http://localhost");
  const load = pages[`/src/app${url.pathname}/page.tsx`];
  if (!load) throw new Error(`No page for ${href}`);
  return renderPage(browser, load() as never, Object.fromEntries(url.searchParams));
}

async function allPages(browser: Browser, href: string) {
  const found: string[] = [];
  let next: string | undefined = href;
  while (next) {
    const html = await open(browser, next);
    found.push(...ids(html), ...ids(html, "data-item-id"));
    next = html.match(/<a[^>]*href="([^"]+)"[^>]*>Next<\/a>/)?.[1]?.replaceAll("&amp;", "&");
  }
  return found;
}

function clearHistory(store: DemoStore) {
  store.engagements = store.engagements!.filter((item) => item.clinicId !== "clinic-1" && item.practitionerId !== "prac-1");
  store.opportunities = store.opportunities.filter((item) => item.clinicId !== "clinic-1");
  store.applications = store.applications.filter((item) => store.opportunities.some((opp) => opp.id === item.opportunityId));
}

async function fixture() {
  const w = await world(clearHistory);
  const rental = await funded(w, "rental", futureWeekday(undefined, 0));
  const a1 = await funded(w, "assignment", futureWeekday(undefined, 1));
  const a2 = await funded(w, "assignment", futureWeekday(undefined, 2));
  const postings: string[] = [];
  for (let i = 0; i < 4; i += 1) {
    const posted = await w.clinic.run(() =>
      createOpportunity({ clinicId: "clinic-1", title: `Open cover ${i}`, specialty: "Dentistry", procedureCategory: "Root canal treatment", experienceYearsRequired: 1, ...slot(futureWeekday(undefined, 3 + i)), compensation: 20000, description: "Fictional." }),
    );
    postings.push(posted.id!);
  }
  const completed: string[] = [];
  await mutate((store) => {
    for (let i = 0; i < 28; i += 1) {
      const source = i % 2 ? a1 : rental;
      const id = `fixture-completed-${i}`;
      const start = new Date(Date.parse(process.env.CLINOVA_TEST_NOW!) - (i + 2) * 86400000).toISOString();
      const quote = quoteSettlement(10000)!;
      store.deals!.push({
        ...source, id, bookingId: undefined, opportunityId: undefined, applicationId: undefined, conversationId: `conv-${id}`,
        status: "released", settled: true, quote, sessionStartAt: start, sessionEndAt: start, updatedAt: start,
        settlement: { earnedBasePaisa: quote.basePaisa, refundPaisa: 0, payoutPaisa: quote.payoutPaisa, platformFeePaisa: quote.platformFeePaisa },
      });
      if (i % 2 === 0) {
        store.engagements!.push({ id: `eng-${id}`, kind: "chair_rental", clinicId: "clinic-1", practitionerId: "prac-1", clinicOwnerUserId: "user-clinic-1", practitionerUserId: "user-prac-1", status: "completed", label: "Completed rental", scheduledAt: start, completedAt: start, isDemo: true });
      }
      completed.push(id);
    }
    store.bookings.push({ id: "fixture-legacy", clinicId: "clinic-1", resourceId: "resource-1-1", practitionerId: "prac-1", ...slot(futureWeekday(undefined, 8)), status: "approved", totalPrice: 14000, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
  });
  return { w, rental: rental.id, assignments: [a1.id, a2.id], postings, completed };
}

async function expectCard(w: World, role: "clinic" | "practitioner", label: string, expected: string[]) {
  const overview = await open(w[role], `/dashboard/${role}`);
  const { href, value } = card(overview, label);
  expect(value).toBe(String(expected.length));
  const listed = await allPages(w[role], href!);
  expect(new Set(listed).size).toBe(listed.length);
  expect([...listed].sort()).toEqual([...expected].sort());
}

describe("03 dashboard counts", () => {
  it("traces the reported 28 completed engagements to seeded review history", async () => {
    const store = fixtureStore();
    const seeded = store.engagements!.filter((item) => item.clinicId === "clinic-1" && item.status === "completed").map((item) => item.id);
    expect(seeded).toHaveLength(28);
    expect(engagementView(store, "clinic", "user-clinic-1", "completed").map((row) => row.id).sort()).toEqual(seeded.sort());
  });

  it("matches every card to the exact IDs on its destination pages", async () => {
    const { w, rental, assignments, postings, completed } = await fixture();
    await expectCard(w, "clinic", "Completed engagements", completed);
    await expectCard(w, "clinic", "Open postings", postings);
    await expectCard(w, "clinic", "Upcoming assignments", assignments);
    await expectCard(w, "clinic", "Upcoming rentals", [rental]);
    await expectCard(w, "clinic", "Pending requests", []);
    await expectCard(w, "clinic", "Awaiting deposit", []);
    await expectCard(w, "clinic", "Cancelled engagements", []);
    const reviews = completed.filter((_, i) => i % 2 === 0 && i + 2 <= 14);
    await expectCard(w, "clinic", "Reviews to submit", reviews.map((id) => `eng-${id}`));
    await expectCard(w, "practitioner", "Completed bookings", completed);
    await expectCard(w, "practitioner", "Confirmed bookings", [rental, ...assignments]);
    await expectCard(w, "practitioner", "Reviews to submit", reviews.map((id) => `eng-${id}`));
    for (const role of ["clinic", "practitioner"] as const) {
      expect(await allPages(w[role], `/dashboard/${role}/bookings?state=legacy`)).toEqual(["fixture-legacy"]);
    }
    const store = await readStore();
    expect(store.ledger!.some((entry) => entry.dealId === "fixture-legacy")).toBe(false);
    await expectCard(w, "practitioner", "Unread notifications", store.notifications.filter((item) => item.userId === "user-prac-1" && !item.read).map((item) => item.id));
    await expectCard(w, "practitioner", "Pending applications", []);
    await expectCard(w, "practitioner", "Invitations", store.invitations.filter((item) => item.practitionerId === "prac-1" && item.status === "sent").map((item) => item.id));
    await expectCard(w, "practitioner", "Saved clinics", store.favorites.filter((item) => item.userId === "user-prac-1" && item.entityType === "clinic").map((item) => item.id));
  });

  it("labels empty views and counts pending requests, deposits, and cancellations", async () => {
    const w = await world(clearHistory);
    expect(await open(w.clinic, "/dashboard/clinic/bookings?state=completed")).toContain("No Completed Engagements");
    expect(await open(w.clinic, "/dashboard/clinic/assignments?view=upcoming")).toContain("No Upcoming Assignments");
    expect(await open(w.clinic, "/dashboard/clinic/opportunities?status=open")).toContain("No open postings.");
    const requested = await requestRental(w, futureWeekday(undefined, 0));
    const awaiting = await agreeRental(w, futureWeekday(undefined, 1));
    const dropped = await requestRental(w, futureWeekday(undefined, 2));
    await w.practitioner.run(() => cancelDealAction(dropped.id, false, "drop"));
    await expectCard(w, "clinic", "Pending requests", [requested.id]);
    await expectCard(w, "clinic", "Awaiting deposit", [awaiting.id]);
    await expectCard(w, "clinic", "Cancelled engagements", [dropped.id]);
    await expectCard(w, "practitioner", "Requested bookings", [requested.id]);
    await expectCard(w, "practitioner", "Awaiting deposit", [awaiting.id]);
    await expectCard(w, "practitioner", "Cancelled bookings", [dropped.id]);
  });

  it("computes utilization and removes only cancelled hours", async () => {
    expect(utilizationPercent(4, 114)).toBe(4);
    expect(utilizationPercent(8, 80)).toBe(10);
    expect(utilizationPercent(0, 0)).toBeNull();

    const w = await world((store) => {
      const clinic = store.clinics.find((item) => item.id === "clinic-1")!;
      clinic.operatingHours = { monday: "08:00-18:00", tuesday: "08:00-18:00", wednesday: "08:00-18:00", thursday: "08:00-18:00", friday: "Closed", saturday: "Closed", sunday: "Closed" };
      clinic.closures = [];
      const chairs = store.resources.filter((item) => item.clinicId === "clinic-1");
      chairs.forEach((chair, index) => {
        chair.available = index < 2;
        chair.archived = index >= 2;
        chair.blockedDates = [];
      });
    });
    const first = await funded(w, "rental", futureWeekday(undefined, 0));
    const second = await funded(w, "rental", futureWeekday(undefined, 1));
    let store = await readStore();
    expect(chairUtilization(store, "user-clinic-1")).toMatchObject({ available: 80, booked: 8, percent: 10 });
    expect(card(await open(w.clinic, "/dashboard/clinic"), "Chair utilization %").value).toBe("10%");
    expect(await allPages(w.clinic, "/dashboard/clinic/bookings?state=booked-hours")).toEqual([first.id, second.id]);

    const request = await w.practitioner.run(() => cancelDealAction(first.id, false, "u1", "request"));
    await w.clinic.run(() => cancelDealAction(first.id, true, "u2", "approve", request.id));
    store = await readStore();
    expect(chairUtilization(store, "user-clinic-1")).toMatchObject({ booked: 4, percent: 5 });
    expect(await allPages(w.clinic, "/dashboard/clinic/bookings?state=booked-hours")).toEqual([second.id]);

    await mutate((current) => current.resources.filter((item) => item.clinicId === "clinic-1").forEach((item) => (item.available = false)));
    expect(card(await open(w.clinic, "/dashboard/clinic"), "Chair utilization %").value).toBe("No offered hours");
  });
});
