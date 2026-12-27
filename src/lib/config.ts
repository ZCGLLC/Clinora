import { createHash, randomBytes } from "crypto";

/**
 * Runtime platform configuration.
 * Demo mode is the default when Supabase is not configured.
 */
export function isDemoMode(): boolean {
  const demoMode = process.env.CLINOVA_DEMO_MODE ?? process.env.CLINORA_DEMO_MODE;
  if (demoMode === "true") return true;
  if (demoMode === "false") return false;
  const hasSupabase =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return !hasSupabase;
}

/** Captured verification and reset mail exists only on a local test server. */
export function localMailCaptureEnabled(): boolean {
  return !process.env.CURSOR_APP_ID?.trim() && !process.env.DATABASE_URL?.trim();
}

export function isSupabaseConfigured(): boolean {
  return (
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) &&
    Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
  );
}

export const sessionCookieName = "clinova_session";
export const legacySessionCookieName = "clinora_session";

/**
 * Session sealing secret.
 * Prefer SESSION_PASSWORD from the environment.
 * Otherwise persist a generated secret in the app database so every server
 * instance can read the same cookie. Never hardcode the secret.
 */
let sessionSecretPromise: Promise<string> | null = null;

export async function getSessionPassword(): Promise<string> {
  const fromEnv = process.env.SESSION_PASSWORD?.trim();
  if (fromEnv && fromEnv.length >= 32) {
    return fromEnv;
  }
  sessionSecretPromise ??= loadOrCreateSessionSecret();
  return sessionSecretPromise;
}

async function loadOrCreateSessionSecret(): Promise<string> {
  const { sql } = await import("@/lib/db");
  const existing = await sql<{ value: string }>(
    "select value from app_runtime where key = $1",
    ["session_password"],
  );
  if (existing[0]?.value && existing[0].value.length >= 32) {
    return existing[0].value;
  }
  const created = randomBytes(32).toString("hex");
  await sql(
    "insert into app_runtime (key, value) values ($1, $2) on conflict (key) do nothing",
    ["session_password", created],
  );
  const stored = await sql<{ value: string }>(
    "select value from app_runtime where key = $1",
    ["session_password"],
  );
  return stored[0]?.value || created;
}

/** Password used to seed demonstration accounts, if configured. */
export function getDemoAccountPassword(): string | null {
  const value = (process.env.CLINOVA_DEMO_PASSWORD ?? process.env.CLINORA_DEMO_PASSWORD)?.trim();
  if (!value || value.length < 8) return null;
  return value;
}

export function demoAccountsConfigured(): boolean {
  return Boolean(getDemoAccountPassword());
}

/** Stable fingerprint for whether demo password env changed (not the password itself). */
export function demoPasswordFingerprint(): string {
  const password = getDemoAccountPassword();
  if (!password) return "unset";
  return createHash("sha256").update(password).digest("hex").slice(0, 12);
}

export const appUrl =
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
