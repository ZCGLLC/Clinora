import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import bcrypt from "bcryptjs";
import { createDemoSeed } from "@/data/demo-seed";
import { sql } from "@/lib/db";
import { setSession } from "@/lib/auth/session";
import { getDemoStore, updateDemoStore } from "@/lib/demo/store";
import { dateKeyInKarachi, weekdayInKarachi } from "@/lib/demo/hours";
import type { DemoStore } from "@/types";

import { Browser } from "./mocks";
export { Browser };

let dir = "";
let seed: DemoStore | null = null;

export function useDisposableDatabase() {
  dir = mkdtempSync(path.join(tmpdir(), "clinova-test-"));
  process.env.CLINOVA_PGLITE_DIR = dir;
  process.env.SESSION_PASSWORD = randomUUID() + randomUUID();
  process.env.ADMIN_PASSWORD = randomUUID();
  delete process.env.DATABASE_URL;
  // Freeze the test clock on a Sunday morning in Karachi.
  process.env.CLINOVA_TEST_NOW = "2027-01-03T04:00:00.000Z";
}

export async function closeDisposableDatabase() {
  const cache = globalThis as unknown as { dbLocal?: Promise<{ close(): Promise<void> }> };
  if (cache.dbLocal) await (await cache.dbLocal).close();
  cache.dbLocal = undefined;
  if (dir) rmSync(dir, { recursive: true, force: true });
}

export async function restartDatabase() {
  const cache = globalThis as unknown as { dbLocal?: Promise<{ close(): Promise<void> }> };
  if (cache.dbLocal) await (await cache.dbLocal).close();
  cache.dbLocal = undefined;
}

export const TEST_PASSWORD = randomUUID();

export function fixtureStore(): DemoStore {
  if (!seed) {
    seed = createDemoSeed();
    const hash = bcrypt.hashSync(TEST_PASSWORD, 4);
    for (const user of seed.users) if (!user.roles.includes("admin")) user.passwordHash = hash;
  }
  return structuredClone(seed);
}

export async function loadStore(store: DemoStore, id = "current") {
  await sql(
    `insert into demo_store (id, payload, updated_at) values ($1, $2::jsonb, now())
     on conflict (id) do update set payload = excluded.payload, updated_at = now()`,
    [id, JSON.stringify(store)],
  );
}

export async function readStore(id = "current"): Promise<DemoStore> {
  const rows = await sql<{ payload: DemoStore }>("select payload from demo_store where id = $1", [id]);
  return rows[0].payload;
}

export async function signIn(userId: string): Promise<Browser> {
  const browser = new Browser();
  await browser.run(async () => {
    const store = await getDemoStore();
    await setSession(store.users.find((user) => user.id === userId)!);
  });
  return browser;
}

export async function mutate(fn: (store: DemoStore) => void) {
  await new Browser().run(() => updateDemoStore(fn));
}

/** Next Tuesday or Wednesday at least two days after `now`, in Karachi. */
export function futureWeekday(now = new Date(process.env.CLINOVA_TEST_NOW || Date.now()), skip = 0): string {
  let found = 0;
  for (let offset = 2; offset < 60; offset += 1) {
    const candidate = new Date(now.getTime() + offset * 86400000);
    const day = weekdayInKarachi(candidate);
    if (day !== "tuesday" && day !== "wednesday") continue;
    if (found === skip) return dateKeyInKarachi(candidate);
    found += 1;
  }
  throw new Error("No weekday found");
}

export function slot(date: string) {
  return {
    startAt: new Date(`${date}T10:00:00+05:00`).toISOString(),
    endAt: new Date(`${date}T14:00:00+05:00`).toISOString(),
  };
}

export async function login(email: string, password = TEST_PASSWORD, browser = new Browser()): Promise<Browser> {
  const { loginAction } = await import("@/lib/auth/actions");
  const form = new FormData();
  form.set("email", email);
  form.set("password", password);
  try {
    const result = await browser.run(() => loginAction(null, form));
    throw new Error(`Login failed: ${result.error}`);
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith("REDIRECT:")) throw error;
  }
  return browser;
}

export async function setClock(iso: string | undefined) {
  await mutate((store) => {
    store.demoNowIso = iso;
  });
}
