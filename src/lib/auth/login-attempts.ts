import "server-only";
import { sql } from "@/lib/db";

const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

export async function loginLocked(email: string): Promise<boolean> {
  const rows = await sql<{ locked_until: string | Date | null }>(
    "select locked_until from login_attempts where email = $1",
    [email],
  );
  const lockedUntil = rows[0]?.locked_until;
  if (!lockedUntil) return false;
  return new Date(lockedUntil).getTime() > Date.now();
}

export async function recordLoginFailure(email: string): Promise<void> {
  await sql(
    `insert into login_attempts (email, failures, locked_until)
     values ($1, 1, null)
     on conflict (email) do update set
       failures = login_attempts.failures + 1,
       locked_until = case
         when login_attempts.failures + 1 >= $2 then now() + ($3 || ' minutes')::interval
         else login_attempts.locked_until
       end`,
    [email, MAX_FAILURES, String(LOCK_MINUTES)],
  );
}

export async function clearLoginFailures(email: string): Promise<void> {
  await sql("delete from login_attempts where email = $1", [email]);
}
