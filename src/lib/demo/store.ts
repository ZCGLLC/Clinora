import "server-only";
import { createDemoSeed } from "@/data/demo-seed";
import { DEMO_SCHEMA_VERSION } from "@/lib/demo/constants";
import { refreshDemoOpportunityDates } from "@/lib/opportunities/lifecycle";
import { reconcileDeals } from "@/lib/deals/engine";
import { marketplaceNow, setDemoClock } from "@/lib/marketplace/clock";
import { sql } from "@/lib/db";
import { DEMO_LIMITS, keepNewest } from "@/lib/demo/limits";
import type { DemoStore } from "@/types";

/**
 * Demonstration store.
 * Records live in the app database so a published demo keeps reviews and
 * bookings across requests. Demo mode never stores real patient data.
 */
let writeQueue: Promise<void> = Promise.resolve();

function isCurrentSchema(store: DemoStore): boolean {
  return (
    (store.schemaVersion === DEMO_SCHEMA_VERSION || store.schemaVersion === 11) &&
    store.clinics.length >= 15 &&
    store.practitioners.length >= 30 &&
    store.opportunities.length >= 20 &&
    (store.engagements?.length || 0) >= 1 &&
    (store.marketplaceReviews?.length || 0) >= 1
  );
}

function migrateStore(store: DemoStore): boolean {
  let changed = store.schemaVersion !== DEMO_SCHEMA_VERSION;
  store.schemaVersion = DEMO_SCHEMA_VERSION;
  store.deals ??= [];
  store.offers ??= [];
  store.dealEvents ??= [];
  store.ledger ??= [];
  store.paymentAttempts ??= [];
  store.withdrawals ??= [];
  store.conversationSafety ??= [];
  store.processedActions ??= [];
  const sara = store.practitioners.find((item) => item.id === "prac-1");
  if (sara && sara.availability.tuesday.length === 1 && sara.availability.tuesday[0]?.end === "13:00") {
    sara.availability.tuesday = [{ start: "09:00", end: "17:00" }];
    changed = true;
  }
  const walkthrough = store.opportunities.find((item) => item.id === "opp-1");
  if (walkthrough && walkthrough.experienceYearsRequired === 4) {
    walkthrough.experienceYearsRequired = 3;
    changed = true;
  }
  if (!store.opportunities.some((item) => item.id === "opp-ineligible")) {
    const source = store.opportunities.find((item) => item.id === "opp-1");
    if (source) {
      store.opportunities.push({
        ...source,
        id: "opp-ineligible",
        title: "Senior Endodontic Cover",
        experienceYearsRequired: 4,
        description: "Demonstration listing used to show a hard experience minimum. No patient information is included.",
      });
      changed = true;
    }
  }
  return changed;
}

async function readStore(): Promise<DemoStore | null> {
  const rows = await sql<{ payload: DemoStore | string }>(
    "select payload from demo_store where id = $1",
    ["current"],
  );
  const payload = rows[0]?.payload;
  if (!payload) return null;
  const parsed = typeof payload === "string" ? (JSON.parse(payload) as DemoStore) : payload;
  return isCurrentSchema(parsed) ? parsed : null;
}

async function writeStore(store: DemoStore): Promise<void> {
  await sql(
    `insert into demo_store (id, payload, updated_at)
     values ($1, $2::jsonb, now())
     on conflict (id) do update set payload = excluded.payload, updated_at = now()`,
    ["current", JSON.stringify(store)],
  );
}

async function ensureStore(): Promise<DemoStore> {
  const current = await readStore();
  if (current) return current;
  const seeded = createDemoSeed();
  await writeStore(seeded);
  return seeded;
}

export async function getDemoStore(): Promise<DemoStore> {
  const store = await ensureStore();
  setDemoClock(store.demoNowIso);
  const migrated = migrateStore(store);
  const dates = refreshDemoOpportunityDates(store.opportunities);
  const deals = reconcileDeals(store, marketplaceNow());
  if (!migrated && !dates && !deals) return store;
  return updateDemoStore((current) => {
    migrateStore(current);
    setDemoClock(current.demoNowIso);
    refreshDemoOpportunityDates(current.opportunities);
    reconcileDeals(current, marketplaceNow());
  });
}

export async function updateDemoStore(
  mutator: (store: DemoStore) => void | Promise<void>,
): Promise<DemoStore> {
  let updated: DemoStore | null = null;
  writeQueue = writeQueue.then(async () => {
    const store = await ensureStore();
    await mutator(store);
    store.notifications = keepNewest(store.notifications, DEMO_LIMITS.notificationsTotal);
    store.dealEvents = keepNewest(store.dealEvents, DEMO_LIMITS.dealEventsTotal);
    store.ledger = keepNewest(store.ledger, DEMO_LIMITS.ledgerTotal);
    store.paymentAttempts = keepNewest(store.paymentAttempts, DEMO_LIMITS.paymentAttemptsTotal);
    store.processedActions = keepNewest(store.processedActions, DEMO_LIMITS.processedActionsTotal);
    await writeStore(store);
    updated = store;
  });
  await writeQueue;
  return updated ?? ensureStore();
}

export async function resetDemoStore(): Promise<DemoStore> {
  const seeded = createDemoSeed();
  await writeStore(seeded);
  return seeded;
}

export { bookingsOverlap } from "@/lib/demo/booking-conflicts";
