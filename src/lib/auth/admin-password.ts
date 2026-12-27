import { createHash, createHmac, timingSafeEqual } from "crypto";
import { getDemoAccountPassword } from "@/lib/config";

/** The administrator password is separate from the demonstration accounts' password. */
export function getAdminPassword(): string | null {
  const value = process.env.ADMIN_PASSWORD?.trim();
  if (!value || value.length < 12 || value.length > 72) return null;
  if (value === getDemoAccountPassword()) return null;
  return value;
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

export function adminPasswordMatches(candidate: string): boolean {
  const expected = getAdminPassword();
  if (!expected) return false;
  return timingSafeEqual(digest(candidate), digest(expected));
}

/** Ties an administrator session to the password that opened it. */
export function adminSessionMark(sessionSecret: string): string | null {
  const password = getAdminPassword();
  if (!password) return null;
  return createHmac("sha256", sessionSecret).update(`admin:${password}`).digest("hex");
}
