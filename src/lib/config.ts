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
export const sessionPassword =
  process.env.SESSION_PASSWORD ||
  "clinora-demo-session-password-change-me-32chars";

export const appUrl =
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
