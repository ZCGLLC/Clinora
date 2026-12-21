import "server-only";
import { cookies } from "next/headers";
import { sealData, unsealData } from "iron-session";
import {
  appUrl,
  getSessionPassword,
  isDemoMode,
  sessionCookieName,
} from "@/lib/config";
import type { ActiveDashboard, UserAccount, UserRole } from "@/types";

export type SessionPayload = {
  userId: string;
  email: string;
  roles: UserRole[];
  activeDashboard: ActiveDashboard;
  fullName: string;
};

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(sessionCookieName)?.value;
  if (!value) return null;
  try {
    const data = await unsealData<SessionPayload>(value, {
      password: getSessionPassword(),
    });
    if (!data?.userId) return null;
    return data;
  } catch {
    return null;
  }
}

export async function setSession(user: UserAccount): Promise<void> {
  const payload: SessionPayload = {
    userId: user.id,
    email: user.email,
    roles: user.roles,
    activeDashboard: user.activeDashboard,
    fullName: user.fullName,
  };
  const sealed = await sealData(payload, { password: getSessionPassword() });
  const cookieStore = await cookies();
  cookieStore.set(sessionCookieName, sealed, {
    httpOnly: true,
    secure: appUrl.startsWith("https"),
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(sessionCookieName);
}

export async function requireSession(
  roles?: UserRole[],
): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  if (roles && !roles.some((role) => session.roles.includes(role))) {
    throw new Error("FORBIDDEN");
  }
  return session;
}

export function demoModeEnabled(): boolean {
  return isDemoMode();
}
