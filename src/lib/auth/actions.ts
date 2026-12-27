"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDemoStore, updateDemoStore } from "@/lib/demo/store";
import { clearSession, getSession, setSession } from "@/lib/auth/session";
import { adminPasswordMatches } from "@/lib/auth/admin-password";
import { isDemoMode, localMailCaptureEnabled } from "@/lib/config";
import { DEMO_LIMITS } from "@/lib/demo/limits";
import type { ActiveDashboard, UserRole } from "@/types";

const credentialsSchema = z.object({
  email: z.string().email().max(120),
  password: z.string().min(8).max(72),
});

const registerSchema = credentialsSchema.extend({
  fullName: z.string().min(2).max(80),
  phone: z.string().max(30).optional(),
  role: z.enum(["practitioner", "clinic_owner"]),
});

export type AuthResult = {
  success: boolean;
  error?: string;
  message?: string;
};

async function leaveDemoWorkspace(): Promise<void> {
  const { cookies } = await import("next/headers");
  (await cookies()).delete("clinova_demo_ws");
}

export async function loginAction(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  const parsed = credentialsSchema.safeParse({
    email: String(formData.get("email") || "").toLowerCase().trim(),
    password: String(formData.get("password") || ""),
  });

  if (!parsed.success) {
    return { success: false, error: "Enter a valid email and password." };
  }

  const { clearLoginFailures, loginLocked, recordLoginFailure } = await import("@/lib/auth/login-attempts");
  if (await loginLocked(parsed.data.email)) {
    return { success: false, error: "Too many sign-in attempts. Please wait and try again." };
  }

  const { cookies } = await import("next/headers");
  const jar = await cookies();
  const previousWorkspace = jar.get("clinova_demo_ws")?.value;
  const restoreWorkspace = () => {
    if (previousWorkspace) jar.set("clinova_demo_ws", previousWorkspace, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
  };
  await leaveDemoWorkspace();

  const store = await getDemoStore();
  const user = store.users.find((u) => u.email === parsed.data.email);
  if (!user || user.suspended) {
    await recordLoginFailure(parsed.data.email);
    restoreWorkspace();
    return { success: false, error: "Invalid email or password." };
  }

  const valid = user.roles.includes("admin")
    ? adminPasswordMatches(parsed.data.password)
    : await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    await recordLoginFailure(parsed.data.email);
    restoreWorkspace();
    return { success: false, error: "Invalid email or password." };
  }
  await clearLoginFailures(parsed.data.email);

  if (!user.emailVerified) {
    restoreWorkspace();
    return {
      success: false,
      error: "Please verify your email before signing in. Check your inbox.",
    };
  }

  await setSession(user);
  redirect(dashboardPathFor(user.activeDashboard));
}

export async function registerAction(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  const parsed = registerSchema.safeParse({
    email: String(formData.get("email") || "").toLowerCase().trim(),
    password: String(formData.get("password") || ""),
    fullName: String(formData.get("fullName") || "").trim(),
    phone: String(formData.get("phone") || "").trim() || undefined,
    role: String(formData.get("role") || ""),
  });

  if (!parsed.success) {
    return {
      success: false,
      error: "Please complete all required fields with a password of at least 8 characters.",
    };
  }

  const { cookies: registerCookies } = await import("next/headers");
  await leaveDemoWorkspace();

  const currentUsers = (await getDemoStore()).users;
  const existing = currentUsers.find(
    (u) => u.email === parsed.data.email,
  );
  if (existing) {
    return { success: false, error: "An account with this email already exists." };
  }
  const registeredUsers = currentUsers.filter((user) => user.isDemo === false).length;
  if (isDemoMode() && registeredUsers >= DEMO_LIMITS.registeredUsers) {
    return { success: false, error: "This preview has reached its registered account limit." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const now = new Date().toISOString();
  const id = `user-${crypto.randomUUID()}`;
  const roles: UserRole[] = [parsed.data.role];
  const activeDashboard: ActiveDashboard =
    parsed.data.role === "clinic_owner" ? "clinic" : "practitioner";

  await updateDemoStore((store) => {
    store.users.push({
      id,
      email: parsed.data.email,
      passwordHash,
      fullName: parsed.data.fullName,
      phone: parsed.data.phone,
      emailVerified: false,
      roles,
      activeDashboard,
      createdAt: now,
      updatedAt: now,
      isDemo: false,
    });

    store.notifications.push({
      id: `notif-${crypto.randomUUID()}`,
      userId: id,
      title: "Welcome to Clinova",
      body: "Complete your onboarding to unlock marketplace features.",
      href:
        parsed.data.role === "clinic_owner"
          ? "/onboarding/clinic"
          : "/onboarding/practitioner",
      read: false,
      createdAt: now,
    });

    store.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      actorUserId: id,
      action: "user.registered",
      entityType: "user",
      entityId: id,
      metadata: { role: parsed.data.role, demo: true },
      createdAt: now,
    });
  });

  const token = crypto.randomUUID();
  const href = `/verify-email?email=${encodeURIComponent(parsed.data.email)}&token=${encodeURIComponent(token)}`;
  await updateDemoStore((store) => {
    store.emailVerificationTokens = [
      ...(store.emailVerificationTokens ?? []).filter((item) => item.email !== parsed.data.email),
      { email: parsed.data.email, token, expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString() },
    ];
    if (localMailCaptureEnabled()) store.localMail = [
      ...(store.localMail ?? []),
      {
        id: `mail-${crypto.randomUUID()}`,
        email: parsed.data.email,
        subject: "Verify your Clinova email",
        body: "Open the verification link to activate this account.",
        href,
        createdAt: now,
      },
    ].slice(-40);
  });
  (await registerCookies()).set("clinova_mail_preview", href, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 30 });
  redirect(`/verify-email?email=${encodeURIComponent(parsed.data.email)}`);
}

export async function verifyEmailAction(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  const email = String(formData.get("email") || "").toLowerCase().trim();
  const token = String(formData.get("token") || "").trim();
  await leaveDemoWorkspace();
  const store = await getDemoStore();
  const record = (store.emailVerificationTokens ?? []).find((item) => item.email === email && item.token === token);
  if (!record || new Date(record.expiresAt) < new Date()) {
    return { success: false, error: "Verification link is invalid or expired." };
  }
  await updateDemoStore((current) => {
    const user = current.users.find((item) => item.email === email);
    if (user) {
      user.emailVerified = true;
      user.updatedAt = new Date().toISOString();
    }
    current.emailVerificationTokens = (current.emailVerificationTokens ?? []).filter((item) => !(item.email === email && item.token === token));
  });
  const verified = (await getDemoStore()).users.find((item) => item.email === email);
  if (!verified || verified.suspended || verified.roles.includes("admin")) return { success: false, error: "Account not found." };
  const { cookies } = await import("next/headers");
  (await cookies()).delete("clinova_mail_preview");
  await setSession(verified);
  redirect(verified.activeDashboard === "clinic" ? "/onboarding/clinic" : "/onboarding/practitioner");
}

export async function changePasswordAction(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Sign in to change your password." };
  const currentPassword = String(formData.get("currentPassword") || "");
  const nextPassword = String(formData.get("nextPassword") || "");
  if (nextPassword.length < 8) return { success: false, error: "Use a new password of at least 8 characters." };
  const store = await getDemoStore();
  const user = store.users.find((item) => item.id === session.userId);
  if (user?.roles.includes("admin")) return { success: false, error: "Change the administrator password in the deployment settings." };
  if (!user || user.isDemo) return { success: false, error: "Demo personas keep the demonstration sign-in. Register a Clinova account to set your own password." };
  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) return { success: false, error: "Current password is incorrect." };
  const passwordHash = await bcrypt.hash(nextPassword, 10);
  await updateDemoStore((current) => {
    const row = current.users.find((item) => item.id === session.userId);
    if (row) {
      row.passwordHash = passwordHash;
      row.updatedAt = new Date().toISOString();
    }
  });
  return { success: true, message: "Password updated." };
}

export async function logoutAction(): Promise<void> {
  await clearSession();
  redirect("/");
}

export async function exploreDemoAction(
  role: "practitioner" | "clinic" | "admin",
): Promise<AuthResult> {
  if (!isDemoMode()) {
    return { success: false, error: "Demonstration previews are available in demonstration mode only." };
  }
  if (role !== "practitioner" && role !== "clinic") {
    return { success: false, error: "Administrative access requires signing in." };
  }
  redirect(role === "clinic" ? "/demo/enter?role=clinic" : "/demo/enter?role=practitioner");
}

export async function resetDemoAction(): Promise<void> {
  if (!isDemoMode()) return;
  const session = await getSession();
  if (!session) redirect("/login");
  const store = await getDemoStore();
  const actor = store.users.find((user) => user.id === session.userId);
  if (!actor?.isDemo || actor.roles.includes("admin")) {
    redirect("/dashboard");
  }
  const { activeStoreId, isDemoWorkspaceId, resetDemoStore } = await import("@/lib/demo/store");
  // Reset is limited to the visitor's own demo workspace.
  if (!isDemoWorkspaceId(await activeStoreId())) redirect("/dashboard");
  await resetDemoStore();
  await clearSession();
  redirect("/");
}

export async function switchDashboardAction(
  dashboard: ActiveDashboard,
): Promise<AuthResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Not signed in." };

  const roleMap: Record<ActiveDashboard, UserRole | "admin"> = {
    practitioner: "practitioner",
    clinic: "clinic_owner",
    admin: "admin",
  };

  if (!session.roles.includes(roleMap[dashboard] as UserRole)) {
    return { success: false, error: "You do not have access to that dashboard." };
  }

  await updateDemoStore((store) => {
    const user = store.users.find((u) => u.id === session.userId);
    if (user) {
      user.activeDashboard = dashboard;
      user.updatedAt = new Date().toISOString();
    }
  });

  const store = await getDemoStore();
  const user = store.users.find((u) => u.id === session.userId);
  if (user) await setSession(user);

  redirect(dashboardPathFor(dashboard));
}

export async function requestPasswordResetAction(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  const email = String(formData.get("email") || "")
    .toLowerCase()
    .trim();
  if (!email) return { success: false, error: "Enter your email address." };

  if (!isDemoMode()) {
    return {
      success: false,
      error: "Password reset email is unavailable right now. Please try again later.",
    };
  }

  if (!localMailCaptureEnabled()) {
    return {
      success: false,
      error: "Password reset email is not available on this preview. Signed-in accounts can change their password in settings.",
    };
  }
  await leaveDemoWorkspace();
  const store = await getDemoStore();
  const user = store.users.find((item) => item.email === email);
  if (user && !user.isDemo && !user.suspended && !user.roles.includes("admin")) {
    const token = crypto.randomUUID();
    const href = `/reset-password?email=${encodeURIComponent(email)}&token=${encodeURIComponent(token)}`;
    await updateDemoStore((current) => {
      current.passwordResetTokens = [
        ...current.passwordResetTokens.filter((item) => item.email !== email),
        { email, token, expiresAt: new Date(Date.now() + 1000 * 60 * 30).toISOString() },
      ].slice(-40);
      current.localMail = [
        ...(current.localMail ?? []),
        {
          id: `mail-${crypto.randomUUID()}`,
          email,
          subject: "Reset your Clinova password",
          body: "Open the reset link to choose a new password.",
          href,
          createdAt: new Date().toISOString(),
        },
      ].slice(-40);
    });
  }

  return {
    success: true,
    message: "If an account exists for that email, a reset message was placed in the local mail capture. This page does not display the reset link.",
  };
}

export async function resetPasswordAction(
  _prev: AuthResult | null,
  formData: FormData,
): Promise<AuthResult> {
  const email = String(formData.get("email") || "")
    .toLowerCase()
    .trim();
  const token = String(formData.get("token") || "");
  const password = String(formData.get("password") || "");

  if (password.length < 8) {
    return { success: false, error: "Password must be at least 8 characters." };
  }

  await leaveDemoWorkspace();
  const store = await getDemoStore();
  const record = store.passwordResetTokens.find(
    (t) => t.email === email && t.token === token,
  );
  if (!record || new Date(record.expiresAt) < new Date()) {
    return { success: false, error: "Reset link is invalid or expired." };
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await updateDemoStore((s) => {
    const user = s.users.find((u) => u.email === email);
    if (user) {
      user.passwordHash = passwordHash;
      user.updatedAt = new Date().toISOString();
    }
    s.passwordResetTokens = s.passwordResetTokens.filter(
      (t) => !(t.email === email && t.token === token),
    );
  });

  return { success: true };
}

function dashboardPathFor(dashboard: ActiveDashboard): string {
  if (dashboard === "admin") return "/dashboard/admin";
  if (dashboard === "clinic") return "/dashboard/clinic";
  return "/dashboard/practitioner";
}
