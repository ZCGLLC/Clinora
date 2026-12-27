import "server-only";
import { cookies, headers } from "next/headers";
import { sealData, unsealData } from "iron-session";
import { adminSessionMark } from "@/lib/auth/admin-password";
import {
  appUrl,
  getSessionPassword,
  isDemoMode,
  legacySessionCookieName,
  sessionCookieName,
} from "@/lib/config";
import type { ActiveDashboard, UserAccount, UserRole } from "@/types";

export type SessionPayload = {
  userId: string;
  email: string;
  roles: UserRole[];
  activeDashboard: ActiveDashboard;
  fullName: string;
  storeId?: string;
  adminMark?: string;
};

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const value =
    cookieStore.get(sessionCookieName)?.value ||
    cookieStore.get(legacySessionCookieName)?.value;
  if (!value) return null;
  try {
    const data = await unsealData<SessionPayload>(value, {
      password: await getSessionPassword(),
    });
    if (!data?.userId) return null;
    const { activeStoreId, getDemoStore } = await import("@/lib/demo/store");
    // Demo personas share ids across workspaces, so a session only works in the store that issued it.
    if ((data.storeId ?? "current") !== (await activeStoreId())) return null;
    const store = await getDemoStore();
    const user = store.users.find((item) => item.id === data.userId);
    if (!user || user.suspended || !user.emailVerified) return null;
    if (user.roles.includes("admin")) {
      const mark = adminSessionMark(await getSessionPassword());
      if (!mark || data.adminMark !== mark || (data.storeId ?? "current") !== "current") return null;
    }
    return {
      userId: user.id,
      email: user.email,
      roles: user.roles,
      activeDashboard: user.activeDashboard,
      fullName: user.fullName,
    };
  } catch {
    return null;
  }
}

/** The workspace recorded in this browser's signed session, even when that workspace is gone. */
export async function sessionWorkspace(): Promise<string | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(sessionCookieName)?.value || cookieStore.get(legacySessionCookieName)?.value;
  if (!value) return null;
  try {
    const data = await unsealData<SessionPayload>(value, { password: await getSessionPassword() });
    return data?.userId ? data.storeId ?? "current" : null;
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
    storeId: await (await import("@/lib/demo/store")).activeStoreId(),
  };
  if (user.roles.includes("admin")) {
    payload.adminMark = adminSessionMark(await getSessionPassword()) ?? undefined;
  }
  const sealed = await sealData(payload, { password: await getSessionPassword() });
  const cookieStore = await cookies();
  const headerStore = await headers();
  const forwardedProto = headerStore.get("x-forwarded-proto") || "";
  cookieStore.set(sessionCookieName, sealed, {
    httpOnly: true,
    secure: forwardedProto === "https" || appUrl.startsWith("https"),
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
  cookieStore.delete(legacySessionCookieName);
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(sessionCookieName);
  cookieStore.delete(legacySessionCookieName);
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
