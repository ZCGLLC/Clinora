"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { bookingsOverlap } from "@/lib/demo/booking-conflicts";
import { getDemoStore, updateDemoStore } from "@/lib/demo/store";

export type ActionResult = { success: boolean; error?: string; id?: string };

export async function createBookingRequest(input: {
  clinicId: string;
  resourceId: string;
  startAt: string;
  endAt: string;
  notes?: string;
}): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Please sign in to request a booking." };
  if (!session.roles.includes("practitioner")) {
    return { success: false, error: "Only practitioners can request clinic bookings." };
  }

  const start = new Date(input.startAt);
  const end = new Date(input.endAt);
  if (!(end > start)) {
    return { success: false, error: "End time must be after start time." };
  }

  const store = await getDemoStore();
  const practitioner = store.practitioners.find((p) => p.userId === session.userId);
  if (!practitioner) {
    return { success: false, error: "Complete practitioner onboarding first." };
  }
  if (practitioner.verificationStatus !== "verified") {
    return {
      success: false,
      error: "Only verified practitioners can request live clinical bookings.",
    };
  }

  const resource = store.resources.find((r) => r.id === input.resourceId);
  if (!resource || resource.clinicId !== input.clinicId) {
    return { success: false, error: "Resource not found." };
  }

  const hours = Math.max(1, (end.getTime() - start.getTime()) / (1000 * 60 * 60));
  const totalPrice = Math.round(resource.hourlyPrice * hours);

  const conflict = store.bookings.some(
    (b) =>
      b.resourceId === input.resourceId &&
      b.status === "approved" &&
      bookingsOverlap(b.startAt, b.endAt, input.startAt, input.endAt),
  );
  if (conflict) {
    return {
      success: false,
      error: "This resource already has an approved booking for the selected time.",
    };
  }

  const id = `booking-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const clinic = store.clinics.find((c) => c.id === input.clinicId);

  await updateDemoStore((s) => {
    s.bookings.push({
      id,
      clinicId: input.clinicId,
      resourceId: input.resourceId,
      practitionerId: practitioner.id,
      startAt: input.startAt,
      endAt: input.endAt,
      status: "requested",
      totalPrice,
      notes: input.notes,
      createdAt: now,
      updatedAt: now,
    });
    if (clinic) {
      s.notifications.push({
        id: `notif-${crypto.randomUUID()}`,
        userId: clinic.ownerUserId,
        title: "New booking request",
        body: `${practitioner.displayName} requested ${resource.name}.`,
        href: "/dashboard/clinic/bookings",
        read: false,
        createdAt: now,
      });
    }
  });

  revalidatePath("/dashboard/clinic/bookings");
  revalidatePath("/dashboard/practitioner/bookings");
  return { success: true, id };
}

export async function respondToBooking(
  bookingId: string,
  decision: "approved" | "declined" | "cancelled",
): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };

  const store = await getDemoStore();
  const booking = store.bookings.find((b) => b.id === bookingId);
  if (!booking) return { success: false, error: "Booking not found." };

  const clinic = store.clinics.find((c) => c.id === booking.clinicId);
  const practitioner = store.practitioners.find((p) => p.id === booking.practitionerId);
  const isClinicOwner = clinic?.ownerUserId === session.userId;
  const isPractitioner = practitioner?.userId === session.userId;

  if (decision === "cancelled") {
    if (!isClinicOwner && !isPractitioner) {
      return { success: false, error: "Forbidden" };
    }
  } else if (!isClinicOwner) {
    return { success: false, error: "Only the clinic owner can approve or decline." };
  }

  if (decision === "approved") {
    const conflict = store.bookings.some(
      (b) =>
        b.id !== booking.id &&
        b.resourceId === booking.resourceId &&
        b.status === "approved" &&
        bookingsOverlap(b.startAt, b.endAt, booking.startAt, booking.endAt),
    );
    if (conflict) {
      return {
        success: false,
        error: "Cannot approve — conflicts with another confirmed booking.",
      };
    }
  }

  await updateDemoStore((s) => {
    const row = s.bookings.find((b) => b.id === bookingId);
    if (!row) return;
    row.status = decision;
    row.updatedAt = new Date().toISOString();
  });

  revalidatePath("/dashboard/clinic/bookings");
  revalidatePath("/dashboard/practitioner/bookings");
  return { success: true };
}

export async function toggleFavorite(input: {
  entityType: "clinic" | "practitioner" | "opportunity";
  entityId: string;
}): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Please sign in to save items." };

  await updateDemoStore((s) => {
    const existing = s.favorites.find(
      (f) =>
        f.userId === session.userId &&
        f.entityType === input.entityType &&
        f.entityId === input.entityId,
    );
    if (existing) {
      s.favorites = s.favorites.filter((f) => f.id !== existing.id);
    } else {
      s.favorites.push({
        id: `fav-${crypto.randomUUID()}`,
        userId: session.userId,
        entityType: input.entityType,
        entityId: input.entityId,
        createdAt: new Date().toISOString(),
      });
    }
  });

  return { success: true };
}

export async function applyToOpportunity(input: {
  opportunityId: string;
  coverMessage: string;
  proposedCompensation?: number;
}): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Please sign in to apply." };

  const store = await getDemoStore();
  const practitioner = store.practitioners.find((p) => p.userId === session.userId);
  if (!practitioner) return { success: false, error: "Practitioner profile required." };
  if (practitioner.verificationStatus !== "verified") {
    return { success: false, error: "Only verified practitioners may apply." };
  }

  const opportunity = store.opportunities.find((o) => o.id === input.opportunityId);
  if (!opportunity || opportunity.status !== "open") {
    return { success: false, error: "Opportunity is not open for applications." };
  }

  if (
    store.applications.some(
      (a) =>
        a.opportunityId === input.opportunityId && a.practitionerId === practitioner.id,
    )
  ) {
    return { success: false, error: "You already applied to this opportunity." };
  }

  const id = `app-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const clinic = store.clinics.find((c) => c.id === opportunity.clinicId);

  await updateDemoStore((s) => {
    s.applications.push({
      id,
      opportunityId: input.opportunityId,
      practitionerId: practitioner.id,
      proposedCompensation: input.proposedCompensation,
      coverMessage: input.coverMessage,
      status: "submitted",
      createdAt: now,
      updatedAt: now,
    });
    if (clinic) {
      s.notifications.push({
        id: `notif-${crypto.randomUUID()}`,
        userId: clinic.ownerUserId,
        title: "New opportunity application",
        body: `${practitioner.displayName} applied to ${opportunity.title}.`,
        href: "/dashboard/clinic/applicants",
        read: false,
        createdAt: now,
      });
    }
  });

  revalidatePath(`/opportunities/${input.opportunityId}`);
  revalidatePath("/dashboard/practitioner/applications");
  return { success: true, id };
}

export async function respondToInvitation(
  invitationId: string,
  decision: "accepted" | "declined",
): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };

  const store = await getDemoStore();
  const invitation = store.invitations.find((i) => i.id === invitationId);
  if (!invitation) return { success: false, error: "Invitation not found." };

  const practitioner = store.practitioners.find((p) => p.id === invitation.practitionerId);
  if (!practitioner || practitioner.userId !== session.userId) {
    return { success: false, error: "Forbidden" };
  }

  await updateDemoStore((s) => {
    const row = s.invitations.find((i) => i.id === invitationId);
    if (row) {
      row.status = decision;
      row.updatedAt = new Date().toISOString();
    }
  });

  revalidatePath("/dashboard/practitioner/invitations");
  return { success: true };
}

export async function sendMessage(input: {
  conversationId: string;
  body: string;
}): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  if (!input.body.trim()) return { success: false, error: "Message cannot be empty." };

  const store = await getDemoStore();
  const conversation = store.conversations.find((c) => c.id === input.conversationId);
  if (!conversation || !conversation.participantIds.includes(session.userId)) {
    return { success: false, error: "Forbidden" };
  }

  await updateDemoStore((s) => {
    s.messages.push({
      id: `msg-${crypto.randomUUID()}`,
      conversationId: input.conversationId,
      senderId: session.userId,
      body: input.body.trim(),
      createdAt: new Date().toISOString(),
      readBy: [session.userId],
    });
    const conv = s.conversations.find((c) => c.id === input.conversationId);
    if (conv) conv.updatedAt = new Date().toISOString();
  });

  revalidatePath("/dashboard/practitioner/messages");
  revalidatePath("/dashboard/clinic/messages");
  return { success: true };
}
