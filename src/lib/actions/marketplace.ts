"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { bookingsOverlap } from "@/lib/demo/booking-conflicts";
import { sessionWithinClinicHours } from "@/lib/demo/hours";
import { quoteBooking } from "@/lib/demo/pricing";
import { DEMO_LIMITS } from "@/lib/demo/limits";
import { getDemoStore, updateDemoStore } from "@/lib/demo/store";
import type { Opportunity, Specialty } from "@/types";
import { marketplaceNow } from "@/lib/marketplace/clock";
import { opportunityApplicationBlock } from "@/lib/opportunities/lifecycle";
import { applicationEligibility } from "@/lib/opportunities/eligibility";
import { cancelDeal, createDeal, ensureConversation, postTextMessage, respondToOffer } from "@/lib/deals/engine";
import { quoteSettlement } from "@/lib/money/settlement";
import { practitionerAvailableForSession } from "@/lib/demo/hours";
import { isOffPlatformPaymentRequest, PAYMENT_REQUEST_BLOCKED } from "@/lib/messages/safety";

export type ActionResult = { success: boolean; error?: string; id?: string };

export async function createBookingRequest(input: {
  clinicId: string;
  resourceId: string;
  startAt: string;
  endAt: string;
  notes?: string;
  includeAssistant?: boolean;
  includeEquipment?: boolean;
  includeConsumables?: boolean;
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
  if (start.getTime() <= marketplaceNow().getTime()) {
    return { success: false, error: "Choose a future date and time." };
  }
  const durationHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
  if (durationHours < 0.5 || durationHours > 12) {
    return { success: false, error: "Choose a session between 30 minutes and 12 hours." };
  }
  if ((input.notes || "").length > DEMO_LIMITS.bookingNotes) {
    return { success: false, error: "Booking notes are too long." };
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
  if (!resource.available) {
    return { success: false, error: "This resource is not available for booking." };
  }

  const clinicForHours = store.clinics.find((c) => c.id === input.clinicId);
  if (!clinicForHours) return { success: false, error: "Clinic not found." };
  const hoursCheck = sessionWithinClinicHours(clinicForHours, input.startAt, input.endAt);
  if (!hoursCheck.ok) {
    return { success: false, error: hoursCheck.reason };
  }
  if (!practitioner.willingToRentSpace) {
    return { success: false, error: "This demonstration profile is not open to renting clinic space." };
  }
  if (!practitionerAvailableForSession(practitioner.availability, input.startAt, input.endAt)) {
    return { success: false, error: "Your listed availability does not cover this session." };
  }
  const practitionerConflict = store.bookings.some(
    (booking) =>
      booking.practitionerId === practitioner.id &&
      ["requested", "awaiting_deposit", "approved", "funded", "in_progress"].includes(booking.status) &&
      bookingsOverlap(booking.startAt, booking.endAt, input.startAt, input.endAt),
  );
  if (practitionerConflict) {
    return { success: false, error: "You already have a session that overlaps this time." };
  }

  const hours = Math.max(0.5, (end.getTime() - start.getTime()) / (1000 * 60 * 60));
  const quote = quoteBooking({
    resource,
    hours,
    includeAssistant: input.includeAssistant,
    includeEquipment: input.includeEquipment,
    includeConsumables: input.includeConsumables,
  });
  const totalPrice = quote.total;

  const conflict = store.bookings.some(
    (b) =>
      b.resourceId === input.resourceId &&
      ["approved", "requested", "awaiting_deposit", "funded", "in_progress"].includes(b.status) &&
      bookingsOverlap(b.startAt, b.endAt, input.startAt, input.endAt),
  );
  if (conflict) {
    return {
      success: false,
      error: "This resource already has a requested or confirmed booking for the selected time.",
    };
  }
  const duplicate = store.bookings.some(
    (booking) =>
      booking.practitionerId === practitioner.id &&
      booking.resourceId === input.resourceId &&
      booking.startAt === input.startAt &&
      booking.endAt === input.endAt &&
      ["requested", "awaiting_deposit", "approved", "funded", "in_progress"].includes(booking.status),
  );
  if (duplicate) {
    return { success: false, error: "This booking request has already been submitted." };
  }
  if (!Number.isFinite(totalPrice) || totalPrice < 0) {
    return { success: false, error: "The booking price could not be calculated." };
  }

  const id = `booking-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const clinic = store.clinics.find((c) => c.id === input.clinicId);

  if (store.bookings.length >= DEMO_LIMITS.bookingsTotal) {
    return { success: false, error: "This demonstration has reached its booking limit." };
  }

  const quoteMoney = quoteSettlement(totalPrice);
  if (!quoteMoney) {
    return { success: false, error: "The booking price could not be calculated." };
  }

  let bookingError: string | undefined;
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
      notes: input.notes?.trim().slice(0, DEMO_LIMITS.bookingNotes),
      createdAt: now,
      updatedAt: now,
    });
    const extras = [
      input.includeAssistant ? "Assistant support" : "",
      input.includeEquipment ? "Equipment add-on" : "",
      input.includeConsumables ? "Optional consumables" : "",
    ].filter(Boolean);
    const created = createDeal(s, {
      kind: "rental",
      clinicId: input.clinicId,
      practitionerId: practitioner.id,
      bookingId: id,
      resourceId: input.resourceId,
      startAt: input.startAt,
      endAt: input.endAt,
      basePaisa: quoteMoney.basePaisa,
      serviceOrResource: resource.name,
      location: clinic ? `${clinic.area}, ${clinic.city}` : "Pakistan",
      extras,
      terms: "Published rental terms. A fixed total is required before funding.",
      senderUserId: session.userId,
      now: marketplaceNow(),
    });
    if (!created.ok) {
      bookingError = created.error;
      s.bookings = s.bookings.filter((item) => item.id !== id);
      return;
    }
    if (created.ok && clinicForHours.bookingMode === "instant" && created.id) {
      const deal = s.deals?.find((item) => item.id === created.id);
      const offer = s.offers?.find((item) => item.id === deal?.activeOfferId);
      if (offer) {
        respondToOffer(s, {
          offerId: offer.id,
          actorUserId: clinicForHours.ownerUserId,
          decision: "accepted",
          now: marketplaceNow(),
        });
      }
    }
    if (clinic) {
      s.notifications.push({
        id: `notif-${crypto.randomUUID()}`,
        userId: clinic.ownerUserId,
        title: "New booking request",
        body: `${practitioner.displayName} requested ${resource.name}. The session is not confirmed until the demonstration deposit is funded.`,
        href: "/dashboard/clinic/bookings",
        read: false,
        createdAt: now,
      });
    }
  });

  if (bookingError) return { success: false, error: bookingError };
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
        ["approved", "funded", "awaiting_deposit", "in_progress"].includes(b.status) &&
        bookingsOverlap(b.startAt, b.endAt, booking.startAt, booking.endAt),
    );
    if (conflict) {
      return {
        success: false,
        error: "Cannot approve — conflicts with another held or confirmed booking.",
      };
    }
  }

  let actionError: string | undefined;
  await updateDemoStore((s) => {
    const row = s.bookings.find((b) => b.id === bookingId);
    if (!row) return;
    if (decision === "approved") {
      const deal = s.deals?.find((item) => item.bookingId === bookingId);
      const offer = s.offers?.find((item) => item.id === deal?.activeOfferId);
      if (!offer) {
        actionError = "This request has no active terms to accept.";
        return;
      }
      const accepted = respondToOffer(s, {
        offerId: offer.id,
        actorUserId: session.userId,
        decision: "accepted",
        now: marketplaceNow(),
      });
      if (!accepted.ok) actionError = accepted.error;
      return;
    }
    row.status = decision;
    row.updatedAt = new Date().toISOString();
    const deal = s.deals?.find((item) => item.bookingId === bookingId);
    if (deal && !deal.settled && ["proposed", "awaiting_deposit", "funding_pending"].includes(deal.status)) {
      cancelDeal(s, {
        dealId: deal.id,
        actorUserId: session.userId,
        idempotencyKey: `booking-cancel:${bookingId}`,
        now: marketplaceNow(),
      });
    }
  });
  if (actionError) return { success: false, error: actionError };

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
    } else if (s.favorites.length < DEMO_LIMITS.favoritesTotal) {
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
  if (isOffPlatformPaymentRequest(input.coverMessage)) {
    return { success: false, error: PAYMENT_REQUEST_BLOCKED };
  }

  const store = await getDemoStore();
  const practitioner = store.practitioners.find((p) => p.userId === session.userId);
  if (!practitioner) return { success: false, error: "Practitioner profile required." };
  if (practitioner.verificationStatus !== "verified") {
    return { success: false, error: "Only verified practitioners may apply." };
  }

  const opportunity = store.opportunities.find((o) => o.id === input.opportunityId);
  if (!opportunity) {
    return { success: false, error: "Opportunity is not open for applications." };
  }
  const clinicForApply = store.clinics.find((item) => item.id === opportunity.clinicId);
  const eligibility = applicationEligibility({
    opportunity,
    practitioner,
    clinic: clinicForApply,
    applications: store.applications,
    actorUserId: session.userId,
  });
  if (eligibility.existingApplicationId) {
    return { success: false, error: "You already applied to this opportunity.", id: eligibility.existingApplicationId };
  }
  if (!eligibility.eligible) {
    return { success: false, error: eligibility.reasons[0] || "You are not eligible for this opportunity." };
  }
  const blocked = opportunityApplicationBlock(opportunity, store.applications, practitioner.id);
  if (blocked) return { success: false, error: blocked };
  if (store.applications.length >= DEMO_LIMITS.applicationsTotal) {
    return { success: false, error: "This demonstration has reached its application limit." };
  }

  const id = `app-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const clinic = store.clinics.find((c) => c.id === opportunity.clinicId);

  let conversationBlocked = false;
  await updateDemoStore((s) => {
    if (clinic) {
      const conversation = ensureConversation(s, {
        participantIds: [clinic.ownerUserId, practitioner.userId],
        subject: `Assignment · ${opportunity.title}`,
        contextType: "opportunity",
        contextId: `${opportunity.id}:${practitioner.id}`,
        now: marketplaceNow(),
      });
      if (!conversation) {
        conversationBlocked = true;
        return;
      }
    }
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
    if (clinic) {
      const conversation = ensureConversation(s, {
        participantIds: [clinic.ownerUserId, practitioner.userId],
        subject: `Assignment · ${opportunity.title}`,
        contextType: "opportunity",
        contextId: `${opportunity.id}:${practitioner.id}`,
        now: marketplaceNow(),
      });
      if (!conversation) return;
      postTextMessage(s, {
        conversationId: conversation.id,
        senderId: session.userId,
        body: (input.coverMessage.trim() || "Application submitted for this demonstration assignment.").slice(0, DEMO_LIMITS.messageLength),
        now: marketplaceNow(),
      });
      s.notifications.push({
        id: `notif-${crypto.randomUUID()}`,
        userId: clinic.ownerUserId,
        title: "Application conversation opened",
        body: `${practitioner.displayName} can now negotiate in Messages.`,
        href: `/dashboard/clinic/messages?conversation=${conversation.id}`,
        read: false,
        createdAt: now,
      });
    }
  });
  if (conversationBlocked) {
    return { success: false, error: "This demonstration has reached its conversation limit." };
  }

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

export async function createOpportunity(input: {
  clinicId: string;
  title: string;
  specialty: Specialty;
  procedureCategory: string;
  experienceYearsRequired: number;
  startAt: string;
  endAt: string;
  compensation: number;
  description: string;
  specialistQualification?: string;
  registrationRequirement?: string;
  requiredProcedure?: string;
  applicationDeadline?: string;
  status?: "draft" | "open";
}): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Please sign in." };
  if (isOffPlatformPaymentRequest(`${input.title} ${input.description}`)) {
    return { success: false, error: PAYMENT_REQUEST_BLOCKED };
  }
  const store = await getDemoStore();
  const clinic = store.clinics.find((c) => c.id === input.clinicId);
  if (!clinic || clinic.ownerUserId !== session.userId) {
    return { success: false, error: "You can only post opportunities for your own clinic." };
  }
  if (store.opportunities.length >= DEMO_LIMITS.opportunitiesTotal) {
    return { success: false, error: "This demonstration has reached its opportunity limit." };
  }
  const hoursCheck = sessionWithinClinicHours(clinic, input.startAt, input.endAt);
  if (!hoursCheck.ok) return { success: false, error: hoursCheck.reason };
  if (/patient\s*name|cnic|medical record/i.test(input.description)) {
    return { success: false, error: "Remove patient-identifying details from the opportunity description." };
  }
  if (input.applicationDeadline && new Date(input.applicationDeadline).getTime() > new Date(input.startAt).getTime()) {
    return { success: false, error: "The application deadline must be on or before the assignment start." };
  }

  const id = `opp-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const durationHours = Math.max(
    1,
    (new Date(input.endAt).getTime() - new Date(input.startAt).getTime()) / 3600000,
  );
  const opportunity: Opportunity = {
    id,
    clinicId: input.clinicId,
    title: input.title,
    specialty: input.specialty,
    procedureCategory: input.procedureCategory,
    requiredQualifications: [
      ...(input.specialty === "Dentistry" ? ["BDS", "Valid PM&DC dental registration"] : ["MBBS", "Dermatology qualification"]),
      ...(input.requiredProcedure?.trim() ? [`Procedure credential: ${input.requiredProcedure.trim()}`] : []),
    ],
    experienceYearsRequired: input.experienceYearsRequired,
    startAt: input.startAt,
    endAt: input.endAt,
    durationHours,
    compensation: input.compensation,
    equipmentProvided: ["As listed on the clinic profile"],
    supportingStaff: ["Reception"],
    applicationDeadline: input.applicationDeadline || input.startAt,
    description: input.description,
    status: input.status === "draft" ? "draft" : "open",
    createdAt: now,
    updatedAt: now,
    isDemo: true,
    specialistQualification: input.specialistQualification,
    registrationRequirement:
      input.registrationRequirement?.trim() ||
      (input.specialty === "Dentistry"
        ? "General dental registration is required. Specialist credentials are listed separately."
        : "Medical registration is required."),
    clinicalReviewNote: input.specialistQualification
      ? "Demonstration requirement flagged for future clinical review."
      : undefined,
  };

  await updateDemoStore((s) => {
    s.opportunities.push(opportunity);
  });
  revalidatePath("/opportunities");
  revalidatePath("/dashboard/clinic/opportunities");
  return { success: true, id };
}

export async function invitePractitioner(input: {
  opportunityId: string;
  practitionerId: string;
  message: string;
}): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Please sign in." };
  const store = await getDemoStore();
  const opportunity = store.opportunities.find((o) => o.id === input.opportunityId);
  const clinic = store.clinics.find((c) => c.id === opportunity?.clinicId);
  if (!opportunity || !clinic || clinic.ownerUserId !== session.userId) {
    return { success: false, error: "Only the clinic owner can send invitations." };
  }
  if (isOffPlatformPaymentRequest(input.message)) {
    return { success: false, error: PAYMENT_REQUEST_BLOCKED };
  }
  if (store.invitations.length >= DEMO_LIMITS.invitationsTotal) {
    return { success: false, error: "This demonstration has reached its invitation limit." };
  }
  const id = `inv-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  let conversationBlocked = false;
  await updateDemoStore((s) => {
    const practitioner = s.practitioners.find((item) => item.id === input.practitionerId);
    if (practitioner) {
      const conversation = ensureConversation(s, {
        participantIds: [clinic.ownerUserId, practitioner.userId],
        subject: `Invitation · ${opportunity.title}`,
        contextType: "invitation",
        contextId: id,
        now: marketplaceNow(),
      });
      if (!conversation) {
        conversationBlocked = true;
        return;
      }
    }
    s.invitations.push({
      id,
      opportunityId: input.opportunityId,
      clinicId: clinic.id,
      practitionerId: input.practitionerId,
      message: input.message,
      status: "sent",
      createdAt: now,
      updatedAt: now,
    });
    if (practitioner) {
      const conversation = ensureConversation(s, {
        participantIds: [clinic.ownerUserId, practitioner.userId],
        subject: `Invitation · ${opportunity.title}`,
        contextType: "invitation",
        contextId: id,
        now: marketplaceNow(),
      });
      if (!conversation) return;
      postTextMessage(s, {
        conversationId: conversation.id,
        senderId: session.userId,
        body: input.message.trim().slice(0, DEMO_LIMITS.messageLength) || "Invitation to a demonstration assignment.",
        now: marketplaceNow(),
      });
      s.notifications.push({
        id: `notif-${crypto.randomUUID()}`,
        userId: practitioner.userId,
        title: "Clinic invitation",
        body: `${clinic.name} invited you to ${opportunity.title}.`,
        href: `/dashboard/practitioner/messages?conversation=${conversation.id}`,
        read: false,
        createdAt: now,
      });
    }
  });
  if (conversationBlocked) {
    return { success: false, error: "This demonstration has reached its conversation limit." };
  }
  revalidatePath("/dashboard/clinic/applicants");
  revalidatePath("/dashboard/practitioner/invitations");
  revalidatePath("/dashboard/practitioner/messages");
  return { success: true, id };
}

export async function reviewApplication(
  applicationId: string,
  decision: "shortlisted" | "accepted" | "declined",
): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  const store = await getDemoStore();
  const application = store.applications.find((a) => a.id === applicationId);
  const opportunity = store.opportunities.find((o) => o.id === application?.opportunityId);
  const clinic = store.clinics.find((c) => c.id === opportunity?.clinicId);
  if (!application || !clinic || clinic.ownerUserId !== session.userId) {
    return { success: false, error: "Forbidden" };
  }
  if (decision === "accepted" && opportunity && (opportunity.status === "reserved" || opportunity.status === "filled")) {
    return { success: false, error: "This assignment is already reserved or filled." };
  }
  let reviewError: string | undefined;
  await updateDemoStore((s) => {
    const row = s.applications.find((a) => a.id === applicationId);
    if (!row) return;
    if (decision !== "accepted" || !opportunity) {
      row.status = decision;
      row.updatedAt = new Date().toISOString();
      return;
    }
    const practitioner = s.practitioners.find((item) => item.id === row.practitionerId);
    if (!practitioner) return;
    const created = createDeal(s, {
      kind: "assignment",
      clinicId: opportunity.clinicId,
      practitionerId: practitioner.id,
      opportunityId: opportunity.id,
      applicationId: row.id,
      startAt: opportunity.startAt,
      endAt: opportunity.endAt,
      basePaisa: Math.round((row.proposedCompensation || opportunity.compensation) * 100),
      serviceOrResource: opportunity.title,
      location: clinic ? `${clinic.area}, ${clinic.city}` : "Pakistan",
      extras: opportunity.equipmentProvided,
      terms: "Selection is provisional until both parties accept the terms and the clinic funds the demonstration deposit.",
      senderUserId: session.userId,
      now: marketplaceNow(),
    });
    if (!created.ok) {
      reviewError = created.error;
      return;
    }
    row.status = "accepted";
    row.updatedAt = new Date().toISOString();
  });
  if (reviewError) return { success: false, error: reviewError };
  revalidatePath("/dashboard/clinic/applicants");
  return { success: true };
}

export async function createClinicResource(input: {
  clinicId: string;
  name: string;
  resourceType: string;
  description: string;
  hourlyPrice: number;
  halfDayPrice: number;
  fullDayPrice: number;
  equipment: string[];
  supportingStaff: string[];
  availableHours?: string;
}): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Please sign in." };
  const store = await getDemoStore();
  const clinic = store.clinics.find((c) => c.id === input.clinicId);
  if (!clinic || clinic.ownerUserId !== session.userId) {
    return { success: false, error: "You can only add resources to your own clinic." };
  }
  const name = input.name.trim();
  const resourceType = input.resourceType.trim();
  if (!name) return { success: false, error: "Enter a resource name." };
  if (!resourceType) return { success: false, error: "Enter a resource type." };
  if (!Number.isFinite(input.hourlyPrice) || input.hourlyPrice <= 0) {
    return { success: false, error: "Enter an hourly price greater than zero." };
  }
  if (store.resources.length >= DEMO_LIMITS.resourcesTotal) {
    return { success: false, error: "This demonstration has reached its resource limit." };
  }
  const id = `resource-${crypto.randomUUID()}`;
  await updateDemoStore((s) => {
    s.resources.push({
      id,
      clinicId: input.clinicId,
      name,
      resourceType,
      availableHours: input.availableHours,
      description: input.description,
      equipment: input.equipment,
      supportingStaff: input.supportingStaff,
      hourlyPrice: input.hourlyPrice,
      halfDayPrice: input.halfDayPrice,
      fullDayPrice: input.fullDayPrice,
      includedConsumables: ["Gloves", "Masks"],
      available: true,
      createdAt: new Date().toISOString(),
    });
  });
  revalidatePath("/dashboard/clinic/resources");
  revalidatePath(`/clinics/${clinic.slug}`);
  return { success: true, id };
}

export async function sendMessage(input: {
  conversationId: string;
  body: string;
}): Promise<ActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  const body = input.body.trim();
  if (!body) return { success: false, error: "Message cannot be empty." };
  if (body.length > DEMO_LIMITS.messageLength) return { success: false, error: "Message is too long." };

  const store = await getDemoStore();
  const conversation = store.conversations.find((c) => c.id === input.conversationId);
  if (!conversation || !conversation.participantIds.includes(session.userId)) {
    return { success: false, error: "Forbidden" };
  }

  const conversationMessages = store.messages.filter((message) => message.conversationId === input.conversationId).length;
  if (conversationMessages >= DEMO_LIMITS.messagesPerConversation || store.messages.length >= DEMO_LIMITS.messagesTotal) {
    return { success: false, error: "This demonstration conversation is full." };
  }

  let sendError: string | undefined;
  await updateDemoStore((s) => {
    const sent = postTextMessage(s, {
      conversationId: input.conversationId,
      senderId: session.userId,
      body,
      now: marketplaceNow(),
    });
    if (!sent.ok) sendError = sent.error;
  });
  if (sendError) return { success: false, error: sendError };

  revalidatePath("/dashboard/practitioner/messages");
  revalidatePath("/dashboard/clinic/messages");
  return { success: true };
}
