"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDemoStore, updateDemoStore } from "@/lib/demo/store";
import { clearSession, getSession, setSession } from "@/lib/auth/session";
import { isDemoMode } from "@/lib/config";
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

  if (!isDemoMode()) {
    // Supabase path placeholder — demo mode covers local exploration.
    return {
      success: false,
      error:
        "Sign-in is temporarily unavailable. Please try again later.",
    };
  }

  const { clearLoginFailures, loginLocked, recordLoginFailure } = await import("@/lib/auth/login-attempts");
  if (await loginLocked(parsed.data.email)) {
    return { success: false, error: "Too many sign-in attempts. Please wait and try again." };
  }

  const store = await getDemoStore();
  const user = store.users.find((u) => u.email === parsed.data.email);
  if (!user || user.suspended) {
    await recordLoginFailure(parsed.data.email);
    return { success: false, error: "Invalid email or password." };
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    await recordLoginFailure(parsed.data.email);
    return { success: false, error: "Invalid email or password." };
  }
  await clearLoginFailures(parsed.data.email);

  if (!user.emailVerified) {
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

  if (!isDemoMode()) {
    return {
      success: false,
      error:
        "Registration is temporarily unavailable. Please try again later.",
    };
  }

  const currentUsers = (await getDemoStore()).users;
  const existing = currentUsers.find(
    (u) => u.email === parsed.data.email,
  );
  if (existing) {
    return { success: false, error: "An account with this email already exists." };
  }
  const registeredUsers = currentUsers.filter((user) => !/^(user-admin|user-prac-\d+|user-clinic-\d+)$/.test(user.id)).length;
  if (registeredUsers >= DEMO_LIMITS.registeredUsers) {
    return { success: false, error: "This demonstration has reached its account limit. Reset the demo to create another account." };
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
      emailVerified: true, // Demo mode auto-verifies for founder exploration
      roles,
      activeDashboard,
      createdAt: now,
      updatedAt: now,
      isDemo: true,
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

  const store = await getDemoStore();
  const user = store.users.find((u) => u.id === id)!;
  await setSession(user);

  redirect(
    parsed.data.role === "clinic_owner"
      ? "/onboarding/clinic"
      : "/onboarding/practitioner",
  );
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
  // Administrative access requires the account password. A public preview must not open it.
  if (role !== "practitioner" && role !== "clinic") {
    return { success: false, error: "Administrative access requires signing in." };
  }
  const store = await getDemoStore();
  const email = role === "clinic" ? "owner@dental7.demo" : "sara.ahmed@clinova.demo";
  const user = store.users.find((u) => u.email === email);
  if (!user) return { success: false, error: "Demonstration preview is unavailable." };
  await setSession({
    ...user,
    activeDashboard: role === "clinic" ? "clinic" : "practitioner",
  });
  redirect(role === "clinic" ? "/dashboard/clinic" : "/dashboard/practitioner");
}

export async function resetDemoAction(): Promise<void> {
  if (!isDemoMode()) return;
  const session = await getSession();
  if (!session) redirect("/login");
  const { resetDemoStore } = await import("@/lib/demo/store");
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

  // Always respond generically. Never return a reset token to the caller.
  // Demonstration mode does not send email; use a configured demo password or register a new account.
  await updateDemoStore((store) => {
    // Clear any prior tokens for this email without issuing a usable client-facing link.
    store.passwordResetTokens = store.passwordResetTokens
      .filter((token) => token.email !== email)
      .slice(-40);
  });

  return {
    success: true,
    message:
      "If an account exists for that email, password reset instructions would be sent when email delivery is configured. In demonstration mode, sign in with your configured demonstration password or create a new account.",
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
