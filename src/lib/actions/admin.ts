"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/session";
import { updateDemoStore } from "@/lib/demo/store";
import type { VerificationStatus } from "@/types";

export type AdminResult = { success: boolean; error?: string };

async function requireAdmin() {
  try {
    return await requireSession(["admin"]);
  } catch {
    return null;
  }
}

export async function reviewPractitioner(input: {
  practitionerId: string;
  newStatus: VerificationStatus;
  notes: string;
  evidenceNotes?: string;
}): Promise<AdminResult> {
  const session = await requireAdmin();
  if (!session) return { success: false, error: "Admin access required." };

  const now = new Date().toISOString();
  await updateDemoStore((store) => {
    const practitioner = store.practitioners.find(
      (p) => p.id === input.practitionerId,
    );
    if (!practitioner) return;
    const previous = practitioner.verificationStatus;
    practitioner.verificationStatus = input.newStatus;
    if (input.newStatus === "verified") {
      practitioner.publicConsent = true;
      practitioner.profileCompletion = 100;
      practitioner.procedures = practitioner.procedures.map((proc, index) =>
        index < 2 ? { ...proc, source: "verified" as const } : proc,
      );
    }
    practitioner.updatedAt = now;
    store.verificationDecisions.push({
      id: `vd-${crypto.randomUUID()}`,
      entityType: "practitioner",
      entityId: practitioner.id,
      reviewerUserId: session.userId,
      previousStatus: previous,
      newStatus: input.newStatus,
      notes: input.notes,
      evidenceNotes: input.evidenceNotes,
      createdAt: now,
    });
    store.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      actorUserId: session.userId,
      action: `practitioner.${input.newStatus}`,
      entityType: "practitioner",
      entityId: practitioner.id,
      metadata: { notes: input.notes },
      createdAt: now,
    });
    store.notifications.push({
      id: `notif-${crypto.randomUUID()}`,
      userId: practitioner.userId,
      title: "Verification update",
      body: `Your practitioner profile is now ${input.newStatus.replaceAll("_", " ")}.`,
      href: "/dashboard/practitioner/verification",
      read: false,
      createdAt: now,
    });
  });

  revalidatePath("/dashboard/admin/practitioners");
  return { success: true };
}

export async function reviewClinic(input: {
  clinicId: string;
  newStatus: VerificationStatus;
  notes: string;
}): Promise<AdminResult> {
  const session = await requireAdmin();
  if (!session) return { success: false, error: "Admin access required." };

  const now = new Date().toISOString();
  await updateDemoStore((store) => {
    const clinic = store.clinics.find((c) => c.id === input.clinicId);
    if (!clinic) return;
    const previous = clinic.verificationStatus;
    clinic.verificationStatus = input.newStatus;
    clinic.published = input.newStatus === "verified";
    clinic.updatedAt = now;
    store.verificationDecisions.push({
      id: `vd-${crypto.randomUUID()}`,
      entityType: "clinic",
      entityId: clinic.id,
      reviewerUserId: session.userId,
      previousStatus: previous,
      newStatus: input.newStatus,
      notes: input.notes,
      createdAt: now,
    });
    store.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      actorUserId: session.userId,
      action: `clinic.${input.newStatus}`,
      entityType: "clinic",
      entityId: clinic.id,
      createdAt: now,
    });
  });

  revalidatePath("/dashboard/admin/clinics");
  return { success: true };
}

export async function suspendUser(userId: string, reason: string): Promise<AdminResult> {
  const session = await requireAdmin();
  if (!session) return { success: false, error: "Admin access required." };
  if (userId === session.userId) {
    return { success: false, error: "You cannot suspend your own admin account." };
  }

  await updateDemoStore((store) => {
    const user = store.users.find((u) => u.id === userId);
    if (!user) return;
    user.suspended = true;
    user.updatedAt = new Date().toISOString();
    store.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      actorUserId: session.userId,
      action: "user.suspended",
      entityType: "user",
      entityId: userId,
      metadata: { reason },
      createdAt: new Date().toISOString(),
    });
  });

  revalidatePath("/dashboard/admin");
  return { success: true };
}

export async function moderateOpportunity(
  opportunityId: string,
  status: "moderated" | "open" | "cancelled",
): Promise<AdminResult> {
  const session = await requireAdmin();
  if (!session) return { success: false, error: "Admin access required." };

  await updateDemoStore((store) => {
    const opportunity = store.opportunities.find((o) => o.id === opportunityId);
    if (!opportunity) return;
    opportunity.status = status;
    opportunity.updatedAt = new Date().toISOString();
    store.auditLogs.push({
      id: `audit-${crypto.randomUUID()}`,
      actorUserId: session.userId,
      action: `opportunity.${status}`,
      entityType: "opportunity",
      entityId: opportunityId,
      createdAt: new Date().toISOString(),
    });
  });

  revalidatePath("/dashboard/admin/opportunities");
  return { success: true };
}
