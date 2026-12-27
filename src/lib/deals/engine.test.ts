import { describe, expect, it } from "vitest";
import {
  cancelDeal,
  createDeal,
  fundDeal,
  removeOwnAttachment,
  postTextMessage,
  reconcileDeals,
  reportConversation,
  openDispute,
  sendOffer,
  releaseDeal,
  requestCompletion,
  resolveDispute,
  respondToOffer,
  startDeal,
} from "@/lib/deals/engine";
import type { DemoStore } from "@/types";

const NOW = new Date("2026-12-28T06:00:00.000Z");

function store(): DemoStore {
  return {
    schemaVersion: 12,
    users: [
      { id: "user-prac-1", email: "sara@demo", passwordHash: "x", fullName: "Sara", emailVerified: true, roles: ["practitioner"], activeDashboard: "practitioner", createdAt: NOW.toISOString(), updatedAt: NOW.toISOString() },
      { id: "user-clinic-1", email: "owner@demo", passwordHash: "x", fullName: "Owner", emailVerified: true, roles: ["clinic_owner"], activeDashboard: "clinic", createdAt: NOW.toISOString(), updatedAt: NOW.toISOString() },
      { id: "user-admin", email: "admin@demo", passwordHash: "x", fullName: "Admin", emailVerified: true, roles: ["admin"], activeDashboard: "admin", createdAt: NOW.toISOString(), updatedAt: NOW.toISOString() },
    ],
    practitioners: [
      {
        id: "prac-1",
        userId: "user-prac-1",
        legalName: "Sara Ahmed",
        displayName: "Dr. Sara Ahmed",
        email: "sara@demo",
        phone: "0300",
        city: "Karachi",
        preferredLocations: ["Malir Cantt"],
        profession: "Dentist",
        primarySpecialty: "Dentistry",
        subspecialties: ["Endodontics"],
        education: "BDS, MDS",
        institution: "Demo",
        yearsExperience: 3,
        bio: "Demo",
        procedures: [],
        employmentHistory: [],
        credentials: [],
        availability: {
          monday: [{ start: "09:00", end: "17:00" }],
          tuesday: [{ start: "09:00", end: "17:00" }],
          wednesday: [{ start: "09:00", end: "17:00" }],
          thursday: [{ start: "09:00", end: "17:00" }],
          friday: [{ start: "09:00", end: "14:00" }],
          saturday: [{ start: "10:00", end: "14:00" }],
          sunday: [],
        },
        travelRadiusKm: 10,
        willingToRentSpace: true,
        willingToAcceptVisiting: true,
        verificationStatus: "verified",
        publicConsent: true,
        profileCompletion: 100,
        createdAt: NOW.toISOString(),
        updatedAt: NOW.toISOString(),
      },
    ],
    clinics: [
      {
        id: "clinic-1",
        ownerUserId: "user-clinic-1",
        name: "Dental 7 Aesthetics",
        slug: "dental-7",
        description: "Demo",
        clinicType: "Dental clinic",
        specialties: ["Dentistry"],
        address: "Plot 10",
        city: "Karachi",
        area: "Malir Cantt",
        latitude: 24.8,
        longitude: 67.2,
        operatingHours: {
          monday: "09:00–20:00",
          tuesday: "09:00–20:00",
          wednesday: "09:00–20:00",
          thursday: "09:00–20:00",
          friday: "09:00–14:00",
          saturday: "10:00–18:00",
          sunday: "Closed",
        },
        contactPhone: "0",
        contactEmail: "desk@demo",
        photos: [],
        amenities: [],
        verificationStatus: "verified",
        published: true,
        cancellationPolicy: "Cancel 24 hours ahead.",
        createdAt: NOW.toISOString(),
        updatedAt: NOW.toISOString(),
        bookingMode: "approval",
      },
    ],
    resources: [
      {
        id: "resource-1-1",
        clinicId: "clinic-1",
        name: "Dental Chair Suite A",
        resourceType: "Dental chair",
        description: "Chair",
        equipment: [],
        supportingStaff: [],
        hourlyPrice: 3500,
        halfDayPrice: 14000,
        fullDayPrice: 24500,
        includedConsumables: [],
        available: true,
        createdAt: NOW.toISOString(),
      },
    ],
    bookings: [],
    opportunities: [
      {
        id: "opp-1",
        clinicId: "clinic-1",
        title: "Visiting Endodontist Required",
        specialty: "Dentistry",
        procedureCategory: "Root canal treatment",
        requiredQualifications: ["BDS"],
        experienceYearsRequired: 3,
        startAt: "2026-12-29T05:00:00.000Z",
        endAt: "2026-12-29T07:00:00.000Z",
        durationHours: 2,
        compensation: 15000,
        equipmentProvided: [],
        supportingStaff: [],
        applicationDeadline: "2026-12-28T13:00:00.000Z",
        description: "Demo",
        status: "open",
        createdAt: NOW.toISOString(),
        updatedAt: NOW.toISOString(),
      },
    ],
    applications: [],
    invitations: [],
    conversations: [],
    messages: [],
    reviews: [],
    favorites: [],
    notifications: [],
    auditLogs: [],
    verificationDecisions: [],
    passwordResetTokens: [],
    deals: [],
    offers: [],
    dealEvents: [],
    ledger: [],
    paymentAttempts: [],
    withdrawals: [],
    conversationSafety: [],
    processedActions: [],
    engagements: [],
  };
}

function agreeAssignment(data: DemoStore) {
  const created = createDeal(data, {
    kind: "assignment",
    clinicId: "clinic-1",
    practitionerId: "prac-1",
    opportunityId: "opp-1",
    startAt: "2026-12-29T05:00:00.000Z",
    endAt: "2026-12-29T07:00:00.000Z",
    basePaisa: 2_500_000,
    serviceOrResource: "Visiting Endodontist Required",
    location: "Malir Cantt, Karachi",
    extras: [],
    terms: "Fixed demonstration assignment.",
    senderUserId: "user-clinic-1",
    now: NOW,
  });
  expect(created.ok).toBe(true);
  const offer = data.offers![0];
  const accepted = respondToOffer(data, { offerId: offer.id, actorUserId: "user-prac-1", decision: "accepted", now: NOW });
  expect(accepted.ok).toBe(true);
  return data.deals![0];
}

describe("deal lifecycle", () => {
  it("funds a visiting assignment once and releases the agreed amounts", () => {
    const data = store();
    const deal = agreeAssignment(data);
    expect(deal.status).toBe("awaiting_deposit");
    expect(startDeal(data, { dealId: deal.id, actorUserId: "user-prac-1", now: new Date("2026-12-29T05:30:00.000Z") }).ok).toBe(false);
    const funded = fundDeal(data, {
      dealId: deal.id,
      actorUserId: "user-clinic-1",
      amountPaisa: 2_625_000,
      outcome: "succeeded",
      idempotencyKey: "fund-1",
      now: NOW,
    });
    expect(funded.ok).toBe(true);
    const again = fundDeal(data, {
      dealId: deal.id,
      actorUserId: "user-clinic-1",
      amountPaisa: 2_625_000,
      outcome: "succeeded",
      idempotencyKey: "fund-1",
      now: NOW,
    });
    expect(again.ok).toBe(true);
    expect(data.paymentAttempts?.filter((item) => item.status === "succeeded")).toHaveLength(1);
    expect(startDeal(data, { dealId: deal.id, actorUserId: "user-clinic-1", now: new Date("2026-12-29T05:05:00.000Z") }).ok).toBe(true);
    expect(requestCompletion(data, { dealId: deal.id, actorUserId: "user-prac-1", note: "Demonstration session completed. No patient information included.", now: new Date("2026-12-29T07:05:00.000Z") }).ok).toBe(true);
    expect(releaseDeal(data, { dealId: deal.id, actorUserId: "user-clinic-1", idempotencyKey: "rel-1", now: new Date("2026-12-29T08:00:00.000Z") }).ok).toBe(true);
    const available = data.ledger!.filter((item) => item.userId === "user-prac-1" && item.bucket === "available").reduce((sum, item) => sum + item.amountPaisa, 0);
    const fees = data.ledger!.filter((item) => item.bucket === "platform_fees").reduce((sum, item) => sum + item.amountPaisa, 0);
    expect(available).toBe(2_375_000);
    expect(fees).toBe(250_000);
    expect(data.engagements?.some((item) => item.status === "completed")).toBe(true);
  });

  it("blocks a rental that ends after closing and confirms the published add-on total", () => {
    const data = store();
    data.bookings.push({
      id: "booking-rental",
      clinicId: "clinic-1",
      resourceId: "resource-1-1",
      practitionerId: "prac-1",
      startAt: "2026-12-29T05:00:00.000Z",
      endAt: "2026-12-29T09:00:00.000Z",
      status: "requested",
      totalPrice: 16000,
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
    });
    const late = createDeal(data, {
      kind: "rental",
      clinicId: "clinic-1",
      practitionerId: "prac-1",
      bookingId: "booking-late",
      resourceId: "resource-1-1",
      startAt: "2026-12-29T14:00:00.000Z",
      endAt: "2026-12-29T16:00:00.000Z",
      basePaisa: 700_000,
      serviceOrResource: "Dental Chair Suite A",
      location: "Malir Cantt, Karachi",
      extras: [],
      terms: "Late session",
      senderUserId: "user-prac-1",
      now: NOW,
    });
    expect(late.ok).toBe(true);
    if (!late.ok) throw new Error(late.error);
    const lateOffer = data.offers!.find((item) => item.dealId === late.id)!;
    const blocked = respondToOffer(data, { offerId: lateOffer.id, actorUserId: "user-clinic-1", decision: "accepted", now: NOW });
    expect(blocked.ok).toBe(false);

    const created = createDeal(data, {
      kind: "rental",
      clinicId: "clinic-1",
      practitionerId: "prac-1",
      bookingId: "booking-rental",
      resourceId: "resource-1-1",
      startAt: "2026-12-29T05:00:00.000Z",
      endAt: "2026-12-29T09:00:00.000Z",
      basePaisa: 1_600_000,
      serviceOrResource: "Dental Chair Suite A",
      location: "Malir Cantt, Karachi",
      extras: ["Assistant", "Equipment"],
      terms: "Half day plus add-ons",
      senderUserId: "user-prac-1",
      now: NOW,
    });
    if (!created.ok) throw new Error(created.error);
    const offer = data.offers!.find((item) => item.dealId === created.id)!;
    expect(respondToOffer(data, { offerId: offer.id, actorUserId: "user-clinic-1", decision: "accepted", now: NOW }).ok).toBe(true);
    const deal = data.deals!.find((item) => item.id === (created.ok ? created.id : ""))!;
    expect(deal.quote?.depositPaisa).toBe(1_680_000);
    expect(deal.quote?.payoutPaisa).toBe(1_520_000);
    expect(fundDeal(data, { dealId: deal.id, actorUserId: "user-prac-1", amountPaisa: 1_680_000, outcome: "succeeded", idempotencyKey: "rent-1", now: NOW }).ok).toBe(true);
    const overlap = fundDeal(data, { dealId: deal.id, actorUserId: "user-prac-1", amountPaisa: 1_000, outcome: "succeeded", idempotencyKey: "rent-2", now: NOW });
    expect(overlap.ok).toBe(false);
  });

  it("rejects underpayment, failed payment, and a second settlement", () => {
    const data = store();
    const deal = agreeAssignment(data);
    expect(fundDeal(data, { dealId: deal.id, actorUserId: "user-clinic-1", amountPaisa: 100, outcome: "succeeded", idempotencyKey: "bad", now: NOW }).ok).toBe(false);
    expect(fundDeal(data, { dealId: deal.id, actorUserId: "user-clinic-1", amountPaisa: 2_625_000, outcome: "failed", idempotencyKey: "fail", now: NOW }).ok).toBe(false);
    expect(data.deals![0].status).toBe("awaiting_deposit");
    expect(cancelDeal(data, { dealId: deal.id, actorUserId: "user-prac-1", idempotencyKey: "cancel-early", now: NOW }).ok).toBe(true);
    expect(data.ledger).toHaveLength(0);
  });

  it("requires the other party to approve a funded cancellation", () => {
    const data = store();
    const deal = agreeAssignment(data);
    expect(fundDeal(data, { dealId: deal.id, actorUserId: "user-clinic-1", amountPaisa: 2_625_000, outcome: "succeeded", idempotencyKey: "fund-cancel", now: NOW }).ok).toBe(true);
    expect(cancelDeal(data, { dealId: deal.id, actorUserId: "user-prac-1", decision: "request", idempotencyKey: "cancel-request", now: NOW }).ok).toBe(true);
    expect(data.deals![0].status).toBe("funded");
    expect(data.deals![0].settled).toBe(false);
    expect(cancelDeal(data, { dealId: deal.id, actorUserId: "user-prac-1", decision: "approve", idempotencyKey: "self-approve", now: NOW }).ok).toBe(false);
    expect(cancelDeal(data, { dealId: deal.id, actorUserId: "user-prac-1", decision: "withdraw", idempotencyKey: "withdraw-1", now: NOW }).ok).toBe(true);
    expect(data.messages.some((message) => message.body === "Cancellation request withdrawn. The booking remains confirmed.")).toBe(true);
    expect(data.notifications.some((item) => item.title === "Cancellation request withdrawn")).toBe(true);
    expect(cancelDeal(data, { dealId: deal.id, actorUserId: "user-prac-1", decision: "request", idempotencyKey: "cancel-request-2", now: NOW }).ok).toBe(true);
    expect(cancelDeal(data, { dealId: deal.id, actorUserId: "user-clinic-1", decision: "approve", idempotencyKey: "other-approve", now: NOW }).ok).toBe(true);
    expect(data.deals![0].status).toBe("refunded");
    expect(data.deals![0].settlement).toEqual({ earnedBasePaisa: 0, refundPaisa: 2_625_000, payoutPaisa: 0, platformFeePaisa: 0 });
  });

  it("partially settles a disputed deposit", () => {
    const data = store();
    const deal = agreeAssignment(data);
    fundDeal(data, { dealId: deal.id, actorUserId: "user-clinic-1", amountPaisa: 2_625_000, outcome: "succeeded", idempotencyKey: "fund-d", now: NOW });
    expect(openDispute(data, { dealId: deal.id, actorUserId: "user-prac-1", reason: "Session ended early.", now: NOW }).ok).toBe(true);
    expect(releaseDeal(data, { dealId: deal.id, actorUserId: "user-clinic-1", idempotencyKey: "nope", now: NOW }).ok).toBe(false);
    const resolved = resolveDispute(data, {
      dealId: deal.id,
      actorUserId: "user-admin",
      resolution: "partial",
      earnedBasePaisa: 1_000_000,
      note: "Agreed earned amount for the demonstration dispute.",
      idempotencyKey: "partial-1",
      now: NOW,
    });
    expect(resolved.ok).toBe(true);
    const refund = data.ledger!.filter((item) => item.bucket === "refunded").reduce((sum, item) => sum + item.amountPaisa, 0);
    const payout = data.ledger!.filter((item) => item.bucket === "available").reduce((sum, item) => sum + item.amountPaisa, 0);
    const fees = data.ledger!.filter((item) => item.bucket === "platform_fees").reduce((sum, item) => sum + item.amountPaisa, 0);
    expect(refund).toBe(1_575_000);
    expect(payout).toBe(950_000);
    expect(fees).toBe(100_000);
  });

  it("keeps a reported conversation available and lets a sender remove only their attachment", () => {
    const data = store();
    data.conversations.push({
      id: "conv-1",
      participantIds: ["user-prac-1", "user-clinic-1"],
      subject: "Demonstration thread",
      updatedAt: NOW.toISOString(),
      createdAt: NOW.toISOString(),
    });
    data.messages.push({
      id: "msg-file",
      conversationId: "conv-1",
      senderId: "user-prac-1",
      body: "Demonstration room photo",
      createdAt: NOW.toISOString(),
      readBy: ["user-prac-1"],
      kind: "attachment",
      attachment: { fileName: "sample-room.png", mimeType: "image/png", sizeBytes: 1200, href: "/demo/attachments/sample-room.png" },
    });
    expect(reportConversation(data, { conversationId: "conv-1", userId: "user-clinic-1", reason: "Demonstration report", now: NOW }).ok).toBe(true);
    expect(data.complaints?.[0]?.relatedEntityId).toBe("conv-1");
    expect(removeOwnAttachment(data, { messageId: "msg-file", userId: "user-clinic-1" }).ok).toBe(false);
    expect(removeOwnAttachment(data, { messageId: "msg-file", userId: "user-prac-1" }).ok).toBe(true);
    expect(data.messages[0]?.attachment).toBeUndefined();
    expect(data.messages[0]?.body).toBe("Demonstration attachment removed.");
  });

  it("stops a conversation once the demonstration message limit is reached", () => {
    const data = store();
    data.messages = Array.from({ length: 200 }, (_, index) => ({
      id: `msg-${index}`,
      conversationId: "conv-1",
      senderId: "user-prac-1",
      body: "Earlier demonstration message",
      createdAt: NOW.toISOString(),
      readBy: ["user-prac-1"],
      kind: "text" as const,
    }));
    const blocked = postTextMessage(data, {
      conversationId: "conv-1",
      senderId: "user-clinic-1",
      body: "One more demonstration message",
      now: NOW,
    });
    expect(blocked.ok).toBe(false);
    expect(data.messages).toHaveLength(200);
  });

  it("rejects an offer whose terms are empty", () => {
    const data = store();
    const created = createDeal(data, {
      kind: "assignment",
      clinicId: "clinic-1",
      practitionerId: "prac-1",
      opportunityId: "opp-1",
      startAt: "2026-12-29T05:00:00.000Z",
      endAt: "2026-12-29T07:00:00.000Z",
      basePaisa: 2_500_000,
      serviceOrResource: "Visiting Endodontist Required",
      location: "Malir Cantt, Karachi",
      extras: [],
      terms: "Fixed demonstration assignment.",
      senderUserId: "user-clinic-1",
      now: NOW,
    });
    expect(created.ok).toBe(true);
    const rejected = sendOffer(data, {
      dealId: created.ok ? created.id! : "",
      senderUserId: "user-clinic-1",
      basePaisa: 2_500_000,
      startAt: "2026-12-30T05:00:00.000Z",
      endAt: "2026-12-30T07:00:00.000Z",
      extras: [],
      terms: "   ",
      now: NOW,
    });
    expect(rejected.ok).toBe(false);
    expect(data.offers).toHaveLength(1);
  });

  it("releases an unfunded hold when the funding deadline passes", () => {
    const data = store();
    const created = createDeal(data, {
      kind: "assignment",
      clinicId: "clinic-1",
      practitionerId: "prac-1",
      opportunityId: "opp-1",
      startAt: "2026-12-31T05:00:00.000Z",
      endAt: "2026-12-31T07:00:00.000Z",
      basePaisa: 2_500_000,
      serviceOrResource: "Visiting Endodontist Required",
      location: "Malir Cantt, Karachi",
      extras: [],
      terms: "Fixed demonstration assignment.",
      senderUserId: "user-clinic-1",
      now: NOW,
    });
    expect(created.ok).toBe(true);
    const offer = data.offers![0]!;
    expect(respondToOffer(data, { offerId: offer.id, actorUserId: "user-prac-1", decision: "accepted", now: NOW }).ok).toBe(true);
    expect(data.opportunities[0]?.status).toBe("reserved");
    expect(reconcileDeals(data, new Date("2026-12-29T05:59:00.000Z"))).toBe(false);
    expect(data.deals![0]?.status).toBe("awaiting_deposit");
    expect(reconcileDeals(data, new Date("2026-12-29T06:00:00.000Z"))).toBe(true);
    expect(data.deals![0]?.status).toBe("cancelled");
    expect(data.opportunities[0]?.status).toBe("open");
  });

  it("reserves an assignment after mutual agreement and reopens it if the hold expires", () => {
    const data = store();
    const deal = agreeAssignment(data);
    expect(data.opportunities[0]?.status).toBe("reserved");
    expect(startDeal(data, { dealId: deal.id, actorUserId: "user-clinic-1", now: new Date("2026-12-29T05:30:00.000Z") }).ok).toBe(false);
    const second = createDeal(data, {
      kind: "assignment",
      clinicId: "clinic-1",
      practitionerId: "prac-1",
      opportunityId: "opp-1",
      startAt: "2026-12-29T08:00:00.000Z",
      endAt: "2026-12-29T09:00:00.000Z",
      basePaisa: 2_000_000,
      serviceOrResource: "Visiting Endodontist Required",
      location: "Malir Cantt, Karachi",
      extras: [],
      terms: "Second attempt",
      senderUserId: "user-clinic-1",
      now: NOW,
    });
    expect(second.ok).toBe(true);
    data.practitioners.push({ ...data.practitioners[0], id: "prac-2", userId: "user-prac-2", displayName: "Dr. Other" });
    data.users.push({ ...data.users[0], id: "user-prac-2", email: "other@demo" });
    const blocked = createDeal(data, {
      kind: "assignment",
      clinicId: "clinic-1",
      practitionerId: "prac-2",
      opportunityId: "opp-1",
      startAt: "2026-12-29T05:00:00.000Z",
      endAt: "2026-12-29T07:00:00.000Z",
      basePaisa: 2_500_000,
      serviceOrResource: "Visiting Endodontist Required",
      location: "Malir Cantt, Karachi",
      extras: [],
      terms: "Competing practitioner",
      senderUserId: "user-clinic-1",
      now: NOW,
    });
    expect(blocked.ok).toBe(false);
    expect(reconcileDeals(data, new Date("2026-12-29T05:00:00.000Z"))).toBe(true);
    expect(data.deals![0]?.status).toBe("cancelled");
    expect(data.opportunities[0]?.status).toBe("open");
  });

  it("does not deliver an explicit off-platform payment request", () => {
    const data = store();
    data.conversations.push({
      id: "conv-pay",
      participantIds: ["user-prac-1", "user-clinic-1"],
      subject: "Demonstration thread",
      updatedAt: NOW.toISOString(),
      createdAt: NOW.toISOString(),
    });
    const blocked = postTextMessage(data, {
      conversationId: "conv-pay",
      senderId: "user-clinic-1",
      body: "Please pay by JazzCash",
      now: NOW,
    });
    expect(blocked.ok).toBe(false);
    expect(data.messages).toHaveLength(0);
    expect(postTextMessage(data, { conversationId: "conv-pay", senderId: "user-clinic-1", body: "The agreed amount is Rs 25,000.", now: NOW }).ok).toBe(true);
  });

  it("keeps a counteroffer on the active price and requires a fresh acceptance", () => {
    const data = store();
    const created = createDeal(data, {
      kind: "assignment",
      clinicId: "clinic-1",
      practitionerId: "prac-1",
      opportunityId: "opp-1",
      startAt: "2026-12-29T05:00:00.000Z",
      endAt: "2026-12-29T07:00:00.000Z",
      basePaisa: 2_500_000,
      serviceOrResource: "Visiting Endodontist Required",
      location: "Malir Cantt, Karachi",
      extras: ["Dental chair"],
      terms: "Fixed demonstration assignment.",
      senderUserId: "user-clinic-1",
      now: NOW,
    });
    expect(created.ok).toBe(true);
    const counter = sendOffer(data, {
      dealId: created.ok ? created.id! : "",
      senderUserId: "user-prac-1",
      basePaisa: 2_800_000,
      startAt: "2026-12-29T05:00:00.000Z",
      endAt: "2026-12-29T07:00:00.000Z",
      extras: ["Dental chair"],
      terms: "Counter demonstration terms.",
      now: NOW,
    });
    expect(counter.ok).toBe(true);
    expect(data.offers![0]?.status).toBe("superseded");
    expect(data.offers![1]?.basePaisa).toBe(2_800_000);
    expect(respondToOffer(data, { offerId: data.offers![0]!.id, actorUserId: "user-clinic-1", decision: "accepted", now: NOW }).ok).toBe(false);
    expect(respondToOffer(data, { offerId: data.offers![1]!.id, actorUserId: "user-clinic-1", decision: "accepted", now: NOW }).ok).toBe(true);
    expect(data.deals![0]?.quote?.depositPaisa).toBe(2_940_000);
  });
});
