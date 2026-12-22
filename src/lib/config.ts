import { createHash, randomBytes } from "crypto";

/**
 * Runtime platform configuration.
 * Demo mode is the default when Supabase is not configured.
 */
export function isDemoMode(): boolean {
  if (process.env.CLINORA_DEMO_MODE === "true") return true;
  if (process.env.CLINORA_DEMO_MODE === "false") return false;
  const hasSupabase =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return !hasSupabase;
}

export function isSupabaseConfigured(): boolean {
  return (
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) &&
    Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
  );
}

export const sessionCookieName = "clinora_session";

/**
 * Session sealing secret.
 * Prefer SESSION_PASSWORD from the environment for stable sessions across restarts.
 * Otherwise generate an ephemeral per-process secret (never hardcoded in source).
 */
let ephemeralSessionSecret: string | null = null;

export function getSessionPassword(): string {
  const fromEnv = process.env.SESSION_PASSWORD?.trim();
  if (fromEnv && fromEnv.length >= 32) {
    return fromEnv;
  }
  if (!ephemeralSessionSecret) {
    ephemeralSessionSecret = randomBytes(32).toString("hex");
  }
  return ephemeralSessionSecret;
}

/** Password used to seed demonstration accounts, if configured. */
export function getDemoAccountPassword(): string | null {
  const value = process.env.CLINORA_DEMO_PASSWORD?.trim();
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
