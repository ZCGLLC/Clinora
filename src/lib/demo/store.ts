import "server-only";
import { createDemoSeed } from "@/data/demo-seed";
import { DEMO_SCHEMA_VERSION } from "@/lib/demo/constants";
import { refreshDemoOpportunityDates } from "@/lib/opportunities/lifecycle";
import { sql } from "@/lib/db";
import type { DemoStore } from "@/types";

/**
 * Demonstration store.
 * Records live in the app database so a published demo keeps reviews and
 * bookings across requests. Demo mode never stores real patient data.
 */
let writeQueue: Promise<void> = Promise.resolve();

function isCurrentSchema(store: DemoStore): boolean {
  return (
    store.schemaVersion === DEMO_SCHEMA_VERSION &&
    store.clinics.length >= 15 &&
    store.practitioners.length >= 30 &&
    store.opportunities.length >= 20 &&
    (store.engagements?.length || 0) >= 1 &&
    (store.marketplaceReviews?.length || 0) >= 1
  );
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
  if (!refreshDemoOpportunityDates(store.opportunities)) return store;
  return updateDemoStore((current) => {
    refreshDemoOpportunityDates(current.opportunities);
  });
}

export async function updateDemoStore(
  mutator: (store: DemoStore) => void | Promise<void>,
): Promise<DemoStore> {
  let updated: DemoStore | null = null;
  writeQueue = writeQueue.then(async () => {
    const store = await ensureStore();
    await mutator(store);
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
