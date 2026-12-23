import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { createDemoSeed } from "@/data/demo-seed";
import { DEMO_SCHEMA_VERSION } from "@/lib/demo/constants";
import type { DemoStore } from "@/types";

/**
 * Demonstration store.
 * Prefers a local .data file when the filesystem is writable (local/dev).
 * On read-only hosted runtimes it stays in memory for the life of the process
 * and reseeds from code on cold start. Demo mode never touches production data.
 */
const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "demo-store.json");

let memoryStore: DemoStore | null = null;
let loadedMtimeMs = 0;
let writeQueue: Promise<void> = Promise.resolve();
let persistEnabled = true;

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

async function fileMtimeMs(): Promise<number> {
  try {
    return (await fs.stat(STORE_PATH)).mtimeMs;
  } catch {
    return 0;
  }
}

async function ensureStore(): Promise<DemoStore> {
  const mtime = await fileMtimeMs();
  if (memoryStore && isCurrentSchema(memoryStore) && (mtime === 0 || mtime === loadedMtimeMs)) {
    return memoryStore;
  }

  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as DemoStore;
    if (isCurrentSchema(parsed)) {
      memoryStore = parsed;
      loadedMtimeMs = mtime;
      return memoryStore;
    }
  } catch {
    // Missing or unreadable store — reseed from code.
  }

  memoryStore = createDemoSeed();
  await persist(memoryStore);
  return memoryStore;
}

async function persist(store: DemoStore): Promise<void> {
  if (!persistEnabled) return;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
    loadedMtimeMs = (await fs.stat(STORE_PATH)).mtimeMs;
  } catch {
    persistEnabled = false;
  }
}

export async function getDemoStore(): Promise<DemoStore> {
  return ensureStore();
}

export async function updateDemoStore(
  mutator: (store: DemoStore) => void | Promise<void>,
): Promise<DemoStore> {
  writeQueue = writeQueue.then(async () => {
    const store = await ensureStore();
    await mutator(store);
    memoryStore = store;
    await persist(store);
  });
  await writeQueue;
  return ensureStore();
}

export async function resetDemoStore(): Promise<DemoStore> {
  memoryStore = createDemoSeed();
  await persist(memoryStore);
  return memoryStore;
}

export { bookingsOverlap } from "@/lib/demo/booking-conflicts";
