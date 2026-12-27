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
  store.privateFiles ??= [];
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

export const demoWorkspaceCookie = "clinova_demo_ws";

export function isDemoWorkspaceId(value: string): boolean {
  return /^demo-[a-z0-9-]{8,80}$/.test(value);
}

export async function activeStoreId(): Promise<string> {
  let value = "";
  try {
    const { cookies } = await import("next/headers");
    value = (await cookies()).get(demoWorkspaceCookie)?.value || "";
  } catch {
    // Cookies are unavailable outside a request, including unit tests.
  }
  if (!isDemoWorkspaceId(value)) return "current";
  // Only workspaces created by createDemoWorkspace are used.
  const rows = await sql<{ id: string }>("select id from demo_store where id = $1", [value]);
  return rows.length > 0 ? value : "current";
}

async function readStore(storeId: string): Promise<DemoStore | null> {
  const rows = await sql<{ payload: DemoStore | string }>(
    "select payload from demo_store where id = $1",
    [storeId],
  );
  const payload = rows[0]?.payload;
  if (!payload) return null;
  const parsed = typeof payload === "string" ? (JSON.parse(payload) as DemoStore) : payload;
  return isCurrentSchema(parsed) ? parsed : null;
}

async function writeStore(store: DemoStore, storeId: string): Promise<void> {
  await sql(
    `insert into demo_store (id, payload, updated_at)
     values ($1, $2::jsonb, now())
     on conflict (id) do update set payload = excluded.payload, updated_at = now()`,
    [storeId, JSON.stringify(store)],
  );
}

async function ensureStore(): Promise<DemoStore> {
  const storeId = await activeStoreId();
  const current = await readStore(storeId);
  if (current) return current;
  const seeded = createDemoSeed();
  await writeStore(seeded, storeId);
  return seeded;
}

export async function createDemoWorkspace(): Promise<string> {
  const storeId = `demo-${crypto.randomUUID()}`;
  await sql(
    "delete from demo_store where id like 'demo-%' and updated_at < now() - interval '7 days'",
  );
  await sql(
    `delete from demo_store where id in (
       select id from demo_store where id like 'demo-%' order by updated_at desc offset $1
     )`,
    [DEMO_LIMITS.demoWorkspaces - 1],
  );
  await writeStore(createDemoSeed(), storeId);
  return storeId;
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
  const storeId = await activeStoreId();
  const run = writeQueue.then(async () => {
    const store = (await readStore(storeId)) ?? createDemoSeed();
    await mutator(store);
    store.notifications = keepNewest(store.notifications, DEMO_LIMITS.notificationsTotal);
    store.dealEvents = keepNewest(store.dealEvents, DEMO_LIMITS.dealEventsTotal);
    store.ledger = keepNewest(store.ledger, DEMO_LIMITS.ledgerTotal);
    store.paymentAttempts = keepNewest(store.paymentAttempts, DEMO_LIMITS.paymentAttemptsTotal);
    store.processedActions = keepNewest(store.processedActions, DEMO_LIMITS.processedActionsTotal);
    await writeStore(store, storeId);
    updated = store;
  });
  writeQueue = run.catch(() => undefined);
  await run;
  return updated ?? ensureStore();
}

function preserveRegisteredAccounts(previous: DemoStore | null, seeded: DemoStore): DemoStore {
  if (!previous) return seeded;
  const registered = previous.users.filter((user) => user.isDemo === false);
  if (registered.length === 0) return seeded;
  const userIds = new Set(registered.map((user) => user.id));
  const clinicIds = new Set(previous.clinics.filter((clinic) => userIds.has(clinic.ownerUserId)).map((clinic) => clinic.id));
  const practitionerIds = new Set(previous.practitioners.filter((item) => userIds.has(item.userId)).map((item) => item.id));
  const keepDeal = (deal: NonNullable<DemoStore["deals"]>[number]) =>
    userIds.has(deal.clinicOwnerUserId) || userIds.has(deal.practitionerUserId);
  const dealIds = new Set((previous.deals ?? []).filter(keepDeal).map((deal) => deal.id));
  seeded.users.push(...registered);
  seeded.clinics.push(...previous.clinics.filter((clinic) => clinicIds.has(clinic.id)));
  seeded.practitioners.push(...previous.practitioners.filter((item) => practitionerIds.has(item.id)));
  seeded.resources.push(...previous.resources.filter((item) => clinicIds.has(item.clinicId)));
  seeded.bookings.push(...previous.bookings.filter((item) => clinicIds.has(item.clinicId) || practitionerIds.has(item.practitionerId)));
  seeded.opportunities.push(...previous.opportunities.filter((item) => clinicIds.has(item.clinicId)));
  seeded.applications.push(...previous.applications.filter((item) => practitionerIds.has(item.practitionerId) || clinicIds.has(previous.opportunities.find((opp) => opp.id === item.opportunityId)?.clinicId || "")));
  seeded.invitations.push(...previous.invitations.filter((item) => practitionerIds.has(item.practitionerId)));
  seeded.conversations.push(...previous.conversations.filter((item) => item.participantIds.some((id) => userIds.has(id))));
  const conversationIds = new Set(seeded.conversations.map((item) => item.id));
  seeded.messages.push(...previous.messages.filter((item) => conversationIds.has(item.conversationId) && previous.conversations.some((conversation) => conversation.id === item.conversationId && conversation.participantIds.some((id) => userIds.has(id)))));
  seeded.favorites.push(...previous.favorites.filter((item) => userIds.has(item.userId)));
  seeded.notifications.push(...previous.notifications.filter((item) => userIds.has(item.userId)));
  seeded.auditLogs.push(...previous.auditLogs.filter((item) => userIds.has(item.actorUserId)));
  seeded.deals = [...(seeded.deals ?? []), ...(previous.deals ?? []).filter(keepDeal)];
  seeded.offers = [...(seeded.offers ?? []), ...(previous.offers ?? []).filter((offer) => dealIds.has(offer.dealId))];
  seeded.dealEvents = [...(seeded.dealEvents ?? []), ...(previous.dealEvents ?? []).filter((event) => dealIds.has(event.dealId))];
  seeded.ledger = [...(seeded.ledger ?? []), ...(previous.ledger ?? []).filter((entry) => entry.dealId ? dealIds.has(entry.dealId) : Boolean(entry.userId && userIds.has(entry.userId)))];
  seeded.paymentAttempts = [...(seeded.paymentAttempts ?? []), ...(previous.paymentAttempts ?? []).filter((item) => dealIds.has(item.dealId))];
  seeded.withdrawals = [...(seeded.withdrawals ?? []), ...(previous.withdrawals ?? []).filter((item) => userIds.has(item.userId))];
  seeded.engagements = [...(seeded.engagements ?? []), ...(previous.engagements ?? []).filter((item) => clinicIds.has(item.clinicId) || practitionerIds.has(item.practitionerId))];
  seeded.marketplaceReviews = [...(seeded.marketplaceReviews ?? []), ...(previous.marketplaceReviews ?? []).filter((item) => userIds.has(item.reviewerUserId))];
  seeded.localMail = previous.localMail ?? [];
  seeded.privateFiles = (previous.privateFiles ?? []).filter((file) => userIds.has(file.ownerUserId));
  seeded.emailVerificationTokens = (previous.emailVerificationTokens ?? []).filter((token) => registered.some((user) => user.email === token.email));
  seeded.passwordResetTokens = previous.passwordResetTokens.filter((token) => registered.some((user) => user.email === token.email));
  return seeded;
}

export async function resetDemoStore(): Promise<DemoStore> {
  const storeId = await activeStoreId();
  const previous = await readStore(storeId);
  const seeded = storeId === "current" ? preserveRegisteredAccounts(previous, createDemoSeed()) : createDemoSeed();
  await writeStore(seeded, storeId);
  return seeded;
}

export { bookingsOverlap } from "@/lib/demo/booking-conflicts";
