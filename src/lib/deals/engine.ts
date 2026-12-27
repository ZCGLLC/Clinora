import { bookingsOverlap } from "@/lib/demo/booking-conflicts";
import { practitionerAvailableForSession, sessionWithinClinicHours } from "@/lib/demo/hours";
import {
  quotePartialSettlement,
  quoteSettlementFromPaisa,
  type SettlementQuote,
} from "@/lib/money/settlement";
import { anyOffPlatformPaymentRequest, isOffPlatformPaymentRequest, PAYMENT_REQUEST_BLOCKED } from "@/lib/messages/safety";
import {
  AUTO_RELEASE_HOURS,
  cancellationId,
  type CancellationRequest,
  OFFER_LIFETIME_HOURS,
  type ConversationContextType,
  type DealEvent,
  type DealKind,
  type DealOffer,
  type DealRecord,
  type LedgerEntry,
} from "@/lib/deals/types";
import { DEMO_LIMITS, keepNewest } from "@/lib/demo/limits";
import type { Conversation, DemoStore, Message } from "@/types";

export type EngineResult = { ok: true; id?: string } | { ok: false; error: string };

const HOUR = 60 * 60 * 1000;

function id(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

function ensureCollections(store: DemoStore): void {
  store.deals ??= [];
  store.offers ??= [];
  store.dealEvents ??= [];
  store.ledger ??= [];
  store.paymentAttempts ??= [];
  store.withdrawals ??= [];
  store.conversationSafety ??= [];
  store.processedActions ??= [];
  store.complaints ??= [];
}

function event(
  store: DemoStore,
  dealId: string,
  actorUserId: string,
  action: string,
  reason: string,
  now: Date,
  idempotencyKey?: string,
): void {
  const row: DealEvent = {
    id: id("evt"),
    dealId,
    actorUserId,
    action,
    reason,
    createdAt: now.toISOString(),
    idempotencyKey,
  };
  store.dealEvents!.push(row);
  store.dealEvents = keepNewest(store.dealEvents, DEMO_LIMITS.dealEventsTotal);
}

function messageRoom(store: DemoStore, conversationId: string): boolean {
  const conversationMessages = store.messages.filter((message) => message.conversationId === conversationId).length;
  return conversationMessages < DEMO_LIMITS.messagesPerConversation && store.messages.length < DEMO_LIMITS.messagesTotal;
}

function systemMessage(store: DemoStore, conversationId: string, body: string, now: Date): void {
  if (!messageRoom(store, conversationId)) return;
  const message: Message = {
    id: id("msg"),
    conversationId,
    senderId: "system",
    body: body.slice(0, DEMO_LIMITS.messageLength),
    createdAt: now.toISOString(),
    readBy: [],
    kind: "system",
  };
  store.messages.push(message);
  const conversation = store.conversations.find((item) => item.id === conversationId);
  if (conversation) conversation.updatedAt = now.toISOString();
}

function notify(store: DemoStore, userId: string, title: string, body: string, href: string, now: Date): void {
  store.notifications.push({
    id: id("notif"),
    userId,
    title,
    body,
    href,
    read: false,
    createdAt: now.toISOString(),
  });
  store.notifications = keepNewest(store.notifications, DEMO_LIMITS.notificationsTotal);
}

function ledger(
  store: DemoStore,
  entry: Omit<LedgerEntry, "id" | "createdAt">,
  now: Date,
): void {
  store.ledger!.push({ ...entry, id: id("led"), createdAt: now.toISOString() });
  store.ledger = keepNewest(store.ledger, DEMO_LIMITS.ledgerTotal);
}

export function conversationKey(
  participantIds: string[],
  contextType: ConversationContextType,
  contextId: string,
): string {
  return `${[...participantIds].sort().join(":")}:${contextType}:${contextId}`;
}

export function ensureConversation(
  store: DemoStore,
  input: {
    participantIds: string[];
    subject: string;
    contextType: ConversationContextType;
    contextId: string;
    now: Date;
  },
): Conversation | null {
  ensureCollections(store);
  const key = conversationKey(input.participantIds, input.contextType, input.contextId);
  const existing = store.conversations.find((item) => item.contextKey === key);
  if (existing) return existing;
  if (store.conversations.length >= DEMO_LIMITS.conversationsTotal) return null;
  const conversation: Conversation = {
    id: id("conv"),
    participantIds: [...input.participantIds],
    subject: input.subject,
    contextKey: key,
    contextType: input.contextType,
    contextId: input.contextId,
    createdAt: input.now.toISOString(),
    updatedAt: input.now.toISOString(),
  };
  store.conversations.push(conversation);
  return conversation;
}

function blocked(store: DemoStore, conversationId: string, userId: string, otherId: string): boolean {
  const safety = store.conversationSafety?.find(
    (item) => item.conversationId === conversationId && item.userId === userId,
  );
  return Boolean(safety?.blockedUserIds.includes(otherId));
}

export function postTextMessage(
  store: DemoStore,
  input: { conversationId: string; senderId: string; body: string; now: Date },
): EngineResult {
  ensureCollections(store);
  const conversation = store.conversations.find((item) => item.id === input.conversationId);
  if (!conversation || !conversation.participantIds.includes(input.senderId)) {
    return { ok: false, error: "You cannot open this conversation." };
  }
  const other = conversation.participantIds.find((item) => item !== input.senderId);
  if (other && blocked(store, conversation.id, other, input.senderId)) {
    return { ok: false, error: "This conversation is blocked. You can still report a problem from the transaction." };
  }
  const body = input.body.trim();
  if (!body) return { ok: false, error: "Message cannot be empty." };
  if (body.length > DEMO_LIMITS.messageLength) return { ok: false, error: "Message is too long." };
  if (isOffPlatformPaymentRequest(body)) return { ok: false, error: PAYMENT_REQUEST_BLOCKED };
  if (!messageRoom(store, conversation.id)) return { ok: false, error: "This demonstration conversation is full." };
  const messageId = id("msg");
  store.messages.push({
    id: messageId,
    conversationId: conversation.id,
    senderId: input.senderId,
    body,
    createdAt: input.now.toISOString(),
    readBy: [input.senderId],
    kind: "text",
  });
  conversation.updatedAt = input.now.toISOString();
  return { ok: true, id: messageId };
}

export function attachDemoFile(
  store: DemoStore,
  input: {
    conversationId: string;
    senderId: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    now: Date;
  },
): EngineResult {
  const allowed = ["image/png", "image/jpeg", "application/pdf"];
  if (!allowed.includes(input.mimeType)) return { ok: false, error: "Only demonstration PNG, JPEG, or PDF files can be attached." };
  if (input.sizeBytes <= 0 || input.sizeBytes > 1_000_000) {
    return { ok: false, error: "Attachments must be between 1 byte and 1 MB." };
  }
  if (/patient|cnic|passport|medical.?record/i.test(input.fileName)) {
    return { ok: false, error: "Do not attach patient records, identity documents, or payment details." };
  }
  if (isOffPlatformPaymentRequest(input.fileName)) return { ok: false, error: PAYMENT_REQUEST_BLOCKED };
  const conversation = store.conversations.find((item) => item.id === input.conversationId);
  if (!conversation || !conversation.participantIds.includes(input.senderId)) {
    return { ok: false, error: "You cannot open this conversation." };
  }
  if (!messageRoom(store, conversation.id)) return { ok: false, error: "This demonstration conversation is full." };
  store.messages.push({
    id: id("msg"),
    conversationId: conversation.id,
    senderId: input.senderId,
    body: `Demonstration attachment: ${input.fileName}`.slice(0, DEMO_LIMITS.messageLength),
    createdAt: input.now.toISOString(),
    readBy: [input.senderId],
    kind: "attachment",
    attachment: {
      fileName: input.fileName,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      href: input.mimeType === "application/pdf" ? "/demo/attachments/sample-note.pdf" : "/demo/attachments/sample-room.png",
    },
  });
  conversation.updatedAt = input.now.toISOString();
  return { ok: true };
}

function offerExpiry(startAt: string, now: Date): string {
  const lifetime = now.getTime() + OFFER_LIFETIME_HOURS * HOUR;
  const start = new Date(startAt).getTime();
  return new Date(Math.min(lifetime, start)).toISOString();
}

function fundingDeadline(startAt: string, now: Date): string {
  const day = now.getTime() + 24 * HOUR;
  const start = new Date(startAt).getTime();
  return new Date(Math.min(day, start)).toISOString();
}

export function createDeal(
  store: DemoStore,
  input: {
    kind: DealKind;
    clinicId: string;
    practitionerId: string;
    opportunityId?: string;
    applicationId?: string;
    bookingId?: string;
    resourceId?: string;
    startAt: string;
    endAt: string;
    basePaisa: number;
    serviceOrResource: string;
    location: string;
    extras: string[];
    terms: string;
    senderUserId: string;
    now: Date;
  },
): EngineResult {
  ensureCollections(store);
  const clinic = store.clinics.find((item) => item.id === input.clinicId);
  const practitioner = store.practitioners.find((item) => item.id === input.practitionerId);
  if (!clinic || !practitioner) return { ok: false, error: "Clinic or practitioner not found." };
  if (input.opportunityId) {
    const opportunity = store.opportunities.find((item) => item.id === input.opportunityId);
    if (opportunity && (opportunity.status === "reserved" || opportunity.status === "filled")) {
      const holder = store.deals!.find(
        (deal) =>
          deal.opportunityId === input.opportunityId &&
          deal.practitionerId === input.practitionerId &&
          !["cancelled", "refunded", "released", "partially_settled"].includes(deal.status),
      );
      if (!holder) return { ok: false, error: "This assignment is already reserved or filled." };
    }
  }
  const quote = quoteSettlementFromPaisa(input.basePaisa);
  if (!quote) return { ok: false, error: "Enter a fixed price greater than zero." };
  if (isOffPlatformPaymentRequest(input.terms)) return { ok: false, error: PAYMENT_REQUEST_BLOCKED };

  const existing = store.deals!.find((deal) => {
    if (input.bookingId && deal.bookingId === input.bookingId) return true;
    if (input.opportunityId && deal.opportunityId === input.opportunityId && deal.practitionerId === input.practitionerId) {
      return !["cancelled", "refunded", "released", "partially_settled"].includes(deal.status);
    }
    return false;
  });
  if (existing) return { ok: true, id: existing.id };
  if ((store.deals?.length || 0) >= DEMO_LIMITS.dealsTotal) {
    return { ok: false, error: "This demonstration has reached its agreement limit." };
  }

  const conversation = ensureConversation(store, {
    participantIds: [clinic.ownerUserId, practitioner.userId],
    subject:
      input.kind === "rental"
        ? `Rental · ${input.serviceOrResource}`
        : `Assignment · ${input.serviceOrResource}`,
    contextType: input.bookingId ? "booking" : input.opportunityId ? "opportunity" : "inquiry",
    contextId: input.bookingId || `${input.opportunityId}:${practitioner.id}`,
    now: input.now,
  });
  if (!conversation) return { ok: false, error: "This demonstration has reached its conversation limit." };

  const dealId = id("deal");
  const payerUserId = input.kind === "rental" ? practitioner.userId : clinic.ownerUserId;
  const recipientUserId = input.kind === "rental" ? clinic.ownerUserId : practitioner.userId;
  const deal: DealRecord = {
    id: dealId,
    kind: input.kind,
    status: "proposed",
    clinicId: clinic.id,
    clinicOwnerUserId: clinic.ownerUserId,
    practitionerId: practitioner.id,
    practitionerUserId: practitioner.userId,
    payerUserId,
    recipientUserId,
    opportunityId: input.opportunityId,
    applicationId: input.applicationId,
    bookingId: input.bookingId,
    resourceId: input.resourceId,
    conversationId: conversation.id,
    fundingDeadlineAt: fundingDeadline(input.startAt, input.now),
    sessionStartAt: input.startAt,
    sessionEndAt: input.endAt,
    settled: false,
    cancellationPolicy: clinic.cancellationPolicy,
    createdAt: input.now.toISOString(),
    updatedAt: input.now.toISOString(),
  };
  store.deals!.push(deal);
  const sent = sendOffer(store, {
    dealId,
    senderUserId: input.senderUserId,
    basePaisa: input.basePaisa,
    startAt: input.startAt,
    endAt: input.endAt,
    resourceId: input.resourceId,
    extras: input.extras,
    terms: input.terms,
    now: input.now,
  });
  if (!sent.ok) {
    store.deals = store.deals!.filter((item) => item.id !== dealId);
    return sent;
  }
  event(store, dealId, input.senderUserId, "proposed", "Terms proposed. Posting and negotiation stay free.", input.now);
  return { ok: true, id: dealId };
}

function partyOnDeal(deal: DealRecord, userId: string): boolean {
  return deal.clinicOwnerUserId === userId || deal.practitionerUserId === userId;
}

export function sendOffer(
  store: DemoStore,
  input: {
    dealId: string;
    senderUserId: string;
    basePaisa: number;
    startAt: string;
    endAt: string;
    resourceId?: string;
    extras: string[];
    terms: string;
    now: Date;
  },
): EngineResult {
  ensureCollections(store);
  const deal = store.deals!.find((item) => item.id === input.dealId);
  if (!deal || !partyOnDeal(deal, input.senderUserId)) return { ok: false, error: "You cannot send an offer on this agreement." };
  if (["funded", "in_progress", "completion_requested", "released", "refunded", "partially_settled", "disputed"].includes(deal.status)) {
    return { ok: false, error: "A funded agreement cannot be edited. Open a dispute if the terms need review." };
  }
  if (!quoteSettlementFromPaisa(input.basePaisa)) return { ok: false, error: "Enter a fixed price greater than zero." };
  if (!(new Date(input.endAt) > new Date(input.startAt))) return { ok: false, error: "End time must be after start time." };
  if (new Date(input.startAt).getTime() <= input.now.getTime()) return { ok: false, error: "Choose a future session." };
  const terms = input.terms.trim();
  if (!terms) return { ok: false, error: "Enter the demonstration terms." };
  if (terms.length > DEMO_LIMITS.offerTerms) return { ok: false, error: "Those terms are too long." };
  if (anyOffPlatformPaymentRequest(terms, input.extras)) return { ok: false, error: PAYMENT_REQUEST_BLOCKED };
  if ((store.offers?.length || 0) >= DEMO_LIMITS.offersTotal) {
    return { ok: false, error: "This demonstration has reached its offer limit." };
  }
  if (store.offers!.filter((item) => item.dealId === deal.id).length >= DEMO_LIMITS.offersPerDeal) {
    return { ok: false, error: "This agreement has reached its offer limit." };
  }
  if (!messageRoom(store, deal.conversationId)) return { ok: false, error: "This demonstration conversation is full." };

  if (["awaiting_deposit", "funding_pending"].includes(deal.status)) {
    releaseUnfundedHold(store, deal, input.now);
  }
  for (const offer of store.offers!.filter((item) => item.dealId === deal.id && (item.status === "active" || item.status === "accepted"))) {
    offer.status = "superseded";
  }
  const version = store.offers!.filter((item) => item.dealId === deal.id).length + 1;
  const clinic = store.clinics.find((item) => item.id === deal.clinicId);
  const resource = store.resources.find((item) => item.id === (input.resourceId || deal.resourceId));
  const opportunity = store.opportunities.find((item) => item.id === deal.opportunityId);
  const offer: DealOffer = {
    id: id("offer"),
    dealId: deal.id,
    version,
    senderUserId: input.senderUserId,
    status: "active",
    basePaisa: input.basePaisa,
    startAt: input.startAt,
    endAt: input.endAt,
    resourceId: input.resourceId || deal.resourceId,
    location: clinic ? `${clinic.area}, ${clinic.city}` : "Pakistan",
    serviceOrResource: resource?.name || opportunity?.title || "Demonstration engagement",
    extras: input.extras,
    terms,
    createdAt: input.now.toISOString(),
    expiresAt: offerExpiry(input.startAt, input.now),
  };
  store.offers!.push(offer);
  deal.activeOfferId = offer.id;
  deal.status = "proposed";
  deal.quote = undefined;
  deal.agreedOfferId = undefined;
  deal.sessionStartAt = input.startAt;
  deal.sessionEndAt = input.endAt;
  if (deal.bookingId) {
    const booking = store.bookings.find((item) => item.id === deal.bookingId);
    if (booking && booking.status === "awaiting_deposit") {
      booking.status = "requested";
      booking.updatedAt = input.now.toISOString();
    }
  }
  deal.resourceId = offer.resourceId;
  deal.updatedAt = input.now.toISOString();
  store.messages.push({
    id: id("msg"),
    conversationId: deal.conversationId,
    senderId: input.senderUserId,
    body: `Offer version ${version}`,
    createdAt: input.now.toISOString(),
    readBy: [input.senderUserId],
    kind: "offer",
    offerId: offer.id,
  });
  event(store, deal.id, input.senderUserId, "offer_sent", `Version ${version} sent. Sending indicates the sender agrees to this version.`, input.now);
  return { ok: true, id: offer.id };
}

export function respondToOffer(
  store: DemoStore,
  input: { offerId: string; actorUserId: string; decision: "accepted" | "declined" | "withdrawn"; now: Date },
): EngineResult {
  ensureCollections(store);
  const offer = store.offers!.find((item) => item.id === input.offerId);
  const deal = store.deals!.find((item) => item.id === offer?.dealId);
  if (!offer || !deal || !partyOnDeal(deal, input.actorUserId)) return { ok: false, error: "Offer not found." };
  if (offer.status !== "active" || deal.activeOfferId !== offer.id) {
    return { ok: false, error: "Only the active offer can be answered." };
  }
  if (new Date(offer.expiresAt).getTime() <= input.now.getTime()) {
    offer.status = "expired";
    return { ok: false, error: "This offer has expired." };
  }
  if (input.decision === "withdrawn") {
    if (offer.senderUserId !== input.actorUserId) return { ok: false, error: "Only the sender can withdraw this offer." };
    offer.status = "withdrawn";
    deal.activeOfferId = undefined;
    deal.updatedAt = input.now.toISOString();
    systemMessage(store, deal.conversationId, "The active offer was withdrawn.", input.now);
    event(store, deal.id, input.actorUserId, "offer_withdrawn", "Sender withdrew the active offer.", input.now);
    return { ok: true, id: deal.id };
  }
  if (offer.senderUserId === input.actorUserId) {
    return { ok: false, error: "The recipient must accept or decline this offer." };
  }
  if (input.decision === "declined") {
    offer.status = "declined";
    deal.activeOfferId = undefined;
    deal.updatedAt = input.now.toISOString();
    systemMessage(store, deal.conversationId, "The active offer was declined.", input.now);
    event(store, deal.id, input.actorUserId, "offer_declined", "Recipient declined the active offer.", input.now);
    return { ok: true, id: deal.id };
  }

  const quote = quoteSettlementFromPaisa(offer.basePaisa);
  if (!quote) return { ok: false, error: "The agreed price is not valid." };
  const schedule = validateSchedule(store, deal, offer.startAt, offer.endAt, offer.resourceId);
  if (!schedule.ok) return schedule;

  offer.status = "accepted";
  deal.agreedOfferId = offer.id;
  deal.activeOfferId = offer.id;
  deal.quote = quote;
  deal.status = "awaiting_deposit";
  deal.sessionStartAt = offer.startAt;
  deal.sessionEndAt = offer.endAt;
  deal.fundingDeadlineAt = fundingDeadline(offer.startAt, input.now);
  deal.updatedAt = input.now.toISOString();
  reserveOpportunity(store, deal, input.now);
  if (deal.bookingId) {
    const booking = store.bookings.find((item) => item.id === deal.bookingId);
    if (booking) {
      booking.status = "awaiting_deposit";
      booking.startAt = offer.startAt;
      booking.endAt = offer.endAt;
      booking.totalPrice = quote.basePaisa / 100;
      booking.updatedAt = input.now.toISOString();
    }
  }
  systemMessage(
    store,
    deal.conversationId,
    "Both parties accepted these terms. The engagement is awaiting deposit and is not confirmed.",
    input.now,
  );
  event(store, deal.id, input.actorUserId, "agreed", "Recipient accepted the active offer. Funding is still required.", input.now);
  notify(
    store,
    deal.payerUserId,
    "Deposit required",
    "The agreed terms are waiting for a demonstration deposit. The booking is not confirmed yet.",
    deal.kind === "rental" ? `/dashboard/practitioner/payments/${deal.id}` : `/dashboard/clinic/payments/${deal.id}`,
    input.now,
  );
  return { ok: true, id: deal.id };
}

const HOLDING_DEAL_STATUSES = [
  "awaiting_deposit",
  "funding_pending",
  "funded",
  "in_progress",
  "completion_requested",
  "released",
  "disputed",
];

function reserveOpportunity(store: DemoStore, deal: DealRecord, now: Date): void {
  if (!deal.opportunityId) return;
  const opportunity = store.opportunities.find((item) => item.id === deal.opportunityId);
  if (!opportunity || opportunity.status === "filled" || opportunity.status === "cancelled") return;
  opportunity.status = "reserved";
  opportunity.updatedAt = now.toISOString();
}

function releaseUnfundedHold(store: DemoStore, deal: DealRecord, now: Date): void {
  if (!deal.opportunityId) return;
  const opportunity = store.opportunities.find((item) => item.id === deal.opportunityId);
  if (!opportunity || opportunity.status !== "reserved") return;
  const stillHeld = store.deals!.some(
    (item) =>
      item.id !== deal.id &&
      item.opportunityId === deal.opportunityId &&
      HOLDING_DEAL_STATUSES.includes(item.status),
  );
  if (stillHeld) return;
  opportunity.status = "open";
  opportunity.updatedAt = now.toISOString();
}

function validateSchedule(
  store: DemoStore,
  deal: DealRecord,
  startAt: string,
  endAt: string,
  resourceId?: string,
): EngineResult {
  const clinic = store.clinics.find((item) => item.id === deal.clinicId);
  const practitioner = store.practitioners.find((item) => item.id === deal.practitionerId);
  if (!clinic || !practitioner) return { ok: false, error: "Clinic or practitioner not found." };
  const hours = sessionWithinClinicHours(clinic, startAt, endAt);
  if (!hours.ok) return { ok: false, error: hours.reason || "The clinic is closed at that time." };
  if (!practitionerAvailableForSession(practitioner.availability, startAt, endAt)) {
    return { ok: false, error: "The practitioner is not available for that session." };
  }
  const resource = resourceId || deal.resourceId;
  const conflict = store.bookings.some((booking) => {
    if (booking.id === deal.bookingId) return false;
    if (!["approved", "funded", "in_progress", "awaiting_deposit"].includes(booking.status)) return false;
    const sameResource = resource && booking.resourceId === resource;
    const samePractitioner = booking.practitionerId === deal.practitionerId;
    if (!sameResource && !samePractitioner) return false;
    return bookingsOverlap(booking.startAt, booking.endAt, startAt, endAt);
  });
  if (conflict) return { ok: false, error: "That time overlaps another held or confirmed session." };
  if (deal.opportunityId) {
    const taken = store.deals!.some(
      (item) =>
        item.id !== deal.id &&
        item.opportunityId === deal.opportunityId &&
        ["awaiting_deposit", "funding_pending", "funded", "in_progress", "completion_requested", "released", "disputed"].includes(item.status),
    );
    if (taken) return { ok: false, error: "This assignment is already reserved or confirmed for another practitioner." };
  }
  return { ok: true };
}

function dealHref(deal: DealRecord, userId: string): string {
  return `/dashboard/${userId === deal.clinicOwnerUserId ? "clinic" : "practitioner"}/payments/${deal.id}`;
}

function otherPartyOf(deal: DealRecord, userId: string): string {
  return deal.clinicOwnerUserId === userId ? deal.practitionerUserId : deal.clinicOwnerUserId;
}

function alreadyProcessed(store: DemoStore, key: string): boolean {
  return Boolean(store.processedActions?.includes(key));
}

function markProcessed(store: DemoStore, key: string): void {
  store.processedActions ??= [];
  if (!store.processedActions.includes(key)) store.processedActions.push(key);
  store.processedActions = keepNewest(store.processedActions, DEMO_LIMITS.processedActionsTotal);
}

export function fundDeal(
  store: DemoStore,
  input: {
    dealId: string;
    actorUserId: string;
    amountPaisa: number;
    outcome: "succeeded" | "failed" | "cancelled" | "pending";
    idempotencyKey: string;
    now: Date;
  },
): EngineResult {
  ensureCollections(store);
  const deal = store.deals!.find((item) => item.id === input.dealId);
  if (!deal || deal.payerUserId !== input.actorUserId) return { ok: false, error: "Only the payer can fund this agreement." };
  if (alreadyProcessed(store, input.idempotencyKey)) {
    const own = store.paymentAttempts!.some((item) => item.dealId === deal.id && item.idempotencyKey === input.idempotencyKey);
    return own ? { ok: true, id: input.dealId } : { ok: false, error: "This payment attempt was already used. Reload the transaction." };
  }
  if (!deal.quote || !["awaiting_deposit", "funding_pending"].includes(deal.status)) {
    return { ok: false, error: "This agreement is not awaiting a deposit." };
  }
  if (input.amountPaisa !== deal.quote.depositPaisa) {
    return { ok: false, error: "The deposit must match the agreed amount exactly." };
  }
  if (input.now.getTime() >= new Date(deal.fundingDeadlineAt).getTime()) {
    expireDeal(store, deal, input.now, "The funding deadline passed before payment.");
    return { ok: false, error: "The funding deadline has passed." };
  }

  store.paymentAttempts!.push({
    id: id("pay"),
    dealId: deal.id,
    payerUserId: input.actorUserId,
    amountPaisa: input.amountPaisa,
    status: input.outcome === "succeeded" ? "succeeded" : input.outcome,
    idempotencyKey: input.idempotencyKey,
    createdAt: input.now.toISOString(),
  });
  store.paymentAttempts = keepNewest(store.paymentAttempts, DEMO_LIMITS.paymentAttemptsTotal);

  if (input.outcome === "pending") {
    deal.status = "funding_pending";
    deal.updatedAt = input.now.toISOString();
    event(store, deal.id, input.actorUserId, "funding_pending", "Demonstration payment is pending.", input.now, input.idempotencyKey);
    markProcessed(store, input.idempotencyKey);
    return { ok: true, id: deal.id };
  }
  if (input.outcome !== "succeeded") {
    deal.status = "awaiting_deposit";
    deal.updatedAt = input.now.toISOString();
    event(store, deal.id, input.actorUserId, "funding_failed", `Demonstration payment ${input.outcome}.`, input.now);
    return { ok: false, error: input.outcome === "cancelled" ? "Payment was cancelled. Nothing was held." : "Payment failed. Nothing was held." };
  }

  const offer = store.offers!.find((item) => item.id === deal.agreedOfferId);
  const schedule = validateSchedule(store, deal, deal.sessionStartAt, deal.sessionEndAt, deal.resourceId);
  if (!schedule.ok || !offer || offer.status !== "accepted") {
    store.paymentAttempts!.push({
      id: id("pay"),
      dealId: deal.id,
      payerUserId: input.actorUserId,
      amountPaisa: input.amountPaisa,
      status: "reversed",
      idempotencyKey: `${input.idempotencyKey}:reversal`,
      createdAt: input.now.toISOString(),
    });
    store.paymentAttempts = keepNewest(store.paymentAttempts, DEMO_LIMITS.paymentAttemptsTotal);
    deal.status = "awaiting_deposit";
    event(store, deal.id, "system", "funding_reversed", schedule.ok ? "The accepted terms are no longer active." : schedule.error, input.now);
    return { ok: false, error: "Payment was reversed because the slot or terms are no longer available. Nothing was retained." };
  }

  deal.status = "funded";
  deal.updatedAt = input.now.toISOString();
  ledger(store, { dealId: deal.id, userId: deal.payerUserId, bucket: "held", amountPaisa: deal.quote.depositPaisa, label: "Simulated held deposit" }, input.now);
  if (deal.bookingId) {
    const booking = store.bookings.find((item) => item.id === deal.bookingId);
    if (booking) {
      booking.status = "funded";
      booking.updatedAt = input.now.toISOString();
    }
  }
  if (deal.opportunityId) {
    const opportunity = store.opportunities.find((item) => item.id === deal.opportunityId);
    if (opportunity) {
      opportunity.status = "filled";
      opportunity.updatedAt = input.now.toISOString();
    }
    for (const other of store.deals!.filter((item) => item.opportunityId === deal.opportunityId && item.id !== deal.id)) {
      if (!["released", "refunded", "cancelled", "partially_settled"].includes(other.status)) {
        other.status = "cancelled";
        other.updatedAt = input.now.toISOString();
        systemMessage(store, other.conversationId, "Another practitioner was confirmed for this assignment after funding.", input.now);
      }
    }
  }
  systemMessage(store, deal.conversationId, "Demonstration deposit received. The engagement is funded and confirmed.", input.now);
  event(store, deal.id, input.actorUserId, "funded", "Simulated payment succeeded for the exact deposit.", input.now, input.idempotencyKey);
  for (const note of store.notifications) {
    if (note.href?.includes(deal.id) && note.title === "Deposit required") {
      note.title = "Deposit received";
      note.body = "The demonstration deposit is held. This is not real money.";
      note.read = true;
    }
  }
  notify(store, deal.recipientUserId, "Engagement confirmed", "The demonstration deposit is held. This is not real money.", deal.kind === "rental" ? `/dashboard/clinic/payments/${deal.id}` : `/dashboard/practitioner/payments/${deal.id}`, input.now);
  markProcessed(store, input.idempotencyKey);
  return { ok: true, id: deal.id };
}

export function startDeal(store: DemoStore, input: { dealId: string; actorUserId: string; now: Date }): EngineResult {
  const deal = store.deals?.find((item) => item.id === input.dealId);
  if (!deal || !partyOnDeal(deal, input.actorUserId)) return { ok: false, error: "Engagement not found." };
  if (deal.cancellation?.status === "pending") return { ok: false, error: "A cancellation request is waiting for the other party." };
  if (deal.status !== "funded") return { ok: false, error: "Work can start only after the demonstration deposit is confirmed." };
  if (input.now.getTime() < new Date(deal.sessionStartAt).getTime()) {
    return { ok: false, error: "The session has not started yet." };
  }
  deal.status = "in_progress";
  deal.updatedAt = input.now.toISOString();
  if (deal.bookingId) {
    const booking = store.bookings.find((item) => item.id === deal.bookingId);
    if (booking) booking.status = "in_progress";
  }
  event(store, deal.id, input.actorUserId, "started", "Session marked in progress.", input.now);
  systemMessage(store, deal.conversationId, "The session is in progress.", input.now);
  return { ok: true, id: deal.id };
}

export function requestCompletion(
  store: DemoStore,
  input: { dealId: string; actorUserId: string; note: string; now: Date },
): EngineResult {
  const deal = store.deals?.find((item) => item.id === input.dealId);
  if (!deal || deal.recipientUserId !== input.actorUserId) {
    return { ok: false, error: "Only the recipient can request completion." };
  }
  if (deal.cancellation?.status === "pending") {
    return { ok: false, error: "A cancellation request is waiting for the other party." };
  }
  if (deal.status !== "in_progress") {
    return { ok: false, error: "Start the session before requesting completion." };
  }
  if (/\b(patient name|patient id|cnic|diagnosis|treatment photo)\b/i.test(input.note)) {
    return { ok: false, error: "Keep the completion note free of patient details." };
  }
  if (isOffPlatformPaymentRequest(input.note)) return { ok: false, error: PAYMENT_REQUEST_BLOCKED };
  const requestedAt = input.now.toISOString();
  const later = Math.max(new Date(deal.sessionEndAt).getTime(), input.now.getTime());
  deal.status = "completion_requested";
  if (deal.bookingId) {
    const booking = store.bookings.find((item) => item.id === deal.bookingId);
    if (booking && booking.status !== "completed") booking.status = "in_progress";
  }
  deal.completionRequestedAt = requestedAt;
  deal.completionNote = input.note.trim().slice(0, 400);
  deal.autoReleaseAt = new Date(later + AUTO_RELEASE_HOURS * HOUR).toISOString();
  deal.updatedAt = requestedAt;
  event(store, deal.id, input.actorUserId, "completion_requested", "Recipient requested completion.", input.now);
  systemMessage(
    store,
    deal.conversationId,
    `Completion requested. The payer can approve release, or the demo releases after ${deal.autoReleaseAt} unless a dispute is open.`,
    input.now,
  );
  notify(store, deal.payerUserId, "Completion requested", "Review the demonstration completion request.", deal.kind === "rental" ? `/dashboard/practitioner/payments/${deal.id}` : `/dashboard/clinic/payments/${deal.id}`, input.now);
  return { ok: true, id: deal.id };
}

function creditRelease(store: DemoStore, deal: DealRecord, quote: SettlementQuote, now: Date, label: string): void {
  ledger(store, { dealId: deal.id, userId: deal.payerUserId, bucket: "held", amountPaisa: -quote.depositPaisa, label: "Held deposit released" }, now);
  ledger(store, { dealId: deal.id, userId: deal.recipientUserId, bucket: "available", amountPaisa: quote.payoutPaisa, label: "Available payout" }, now);
  ledger(store, { dealId: deal.id, userId: deal.recipientUserId, bucket: "released", amountPaisa: quote.payoutPaisa, label }, now);
  ledger(store, { dealId: deal.id, bucket: "platform_fees", amountPaisa: quote.platformFeePaisa, label: "Clinova demonstration fees earned" }, now);
}

export function releaseDeal(
  store: DemoStore,
  input: { dealId: string; actorUserId: string; idempotencyKey: string; now: Date; automatic?: boolean },
): EngineResult {
  ensureCollections(store);
  const deal = store.deals!.find((item) => item.id === input.dealId);
  if (!deal || !deal.quote) return { ok: false, error: "Engagement not found." };
  const admin = store.users.find((item) => item.id === input.actorUserId)?.roles.includes("admin");
  if (!input.automatic && deal.payerUserId !== input.actorUserId && !admin) {
    return { ok: false, error: "Only the payer can approve release." };
  }
  if (deal.settled) {
    return deal.status === "released" ? { ok: true, id: deal.id } : { ok: false, error: "This engagement is already settled." };
  }
  if (alreadyProcessed(store, input.idempotencyKey)) return { ok: false, error: "This release was already used. Reload the transaction." };
  if (deal.status === "disputed") return { ok: false, error: "A dispute freezes release." };
  if (deal.cancellation?.status === "pending") return { ok: false, error: "A cancellation request is waiting for the other party." };
  if (deal.status !== "completion_requested") return { ok: false, error: "Release is available after completion is requested." };
  if (input.automatic && deal.autoReleaseAt && input.now.getTime() < new Date(deal.autoReleaseAt).getTime()) {
    return { ok: false, error: "The demonstration release window is still open." };
  }
  deal.status = "released";
  deal.settled = true;
  deal.settlement = {
    earnedBasePaisa: deal.quote.basePaisa,
    refundPaisa: 0,
    payoutPaisa: deal.quote.payoutPaisa,
    platformFeePaisa: deal.quote.platformFeePaisa,
  };
  deal.updatedAt = input.now.toISOString();
  creditRelease(store, deal, deal.quote, input.now, "Released payout");
  if (deal.bookingId) {
    const booking = store.bookings.find((item) => item.id === deal.bookingId);
    if (booking) booking.status = "completed";
  }
  store.engagements ??= [];
  if (!store.engagements.some((item) => item.id === `eng-${deal.id}`)) {
    store.engagements.push({
      id: `eng-${deal.id}`,
      kind: deal.kind === "rental" ? "chair_rental" : "visiting_assignment",
      clinicId: deal.clinicId,
      practitionerId: deal.practitionerId,
      clinicOwnerUserId: deal.clinicOwnerUserId,
      practitionerUserId: deal.practitionerUserId,
      status: "completed",
      label: deal.kind === "rental" ? "Completed rental" : "Completed visiting assignment",
      scheduledAt: deal.sessionStartAt,
      completedAt: input.now.toISOString(),
      isDemo: true,
    });
  }
  event(store, deal.id, input.actorUserId, "released", input.automatic ? "Demo auto-release window ended." : "Payer approved release.", input.now, input.idempotencyKey);
  systemMessage(store, deal.conversationId, "The demonstration payout was released. Reviews can now follow the publication rules.", input.now);
  notify(store, deal.recipientUserId, "Payout released", "The demonstration payout was released to your available balance.", dealHref(deal, deal.recipientUserId), input.now);
  markProcessed(store, input.idempotencyKey);
  return { ok: true, id: deal.id };
}

function refundFundedDeal(
  store: DemoStore,
  deal: NonNullable<DemoStore["deals"]>[number],
  actorUserId: string,
  reason: string,
  idempotencyKey: string,
  now: Date,
): EngineResult {
  if (!deal.quote) return { ok: false, error: "This engagement has no deposit to refund." };
  if (deal.settled) return { ok: false, error: "This engagement is already settled." };
  deal.status = "refunded";
  deal.settled = true;
  deal.updatedAt = now.toISOString();
  deal.settlement = {
    earnedBasePaisa: 0,
    refundPaisa: deal.quote.depositPaisa,
    payoutPaisa: 0,
    platformFeePaisa: 0,
  };
  if (deal.cancellation?.status === "pending") closeCancellation(deal, deal.cancellation, "approved", actorUserId, now);
  ledger(store, { dealId: deal.id, userId: deal.payerUserId, bucket: "held", amountPaisa: -deal.quote.depositPaisa, label: "Held deposit refunded" }, now);
  ledger(store, { dealId: deal.id, userId: deal.payerUserId, bucket: "refunded", amountPaisa: deal.quote.depositPaisa, label: "Full demonstration refund" }, now);
  ledger(store, { dealId: deal.id, userId: deal.recipientUserId, bucket: "refunded", amountPaisa: deal.quote.depositPaisa, label: "Full demonstration refund recorded for the recipient" }, now);
  if (deal.bookingId) {
    const booking = store.bookings.find((item) => item.id === deal.bookingId);
    if (booking) booking.status = "cancelled";
  }
  if (deal.opportunityId) {
    const opportunity = store.opportunities.find((item) => item.id === deal.opportunityId);
    if (opportunity && (opportunity.status === "filled" || opportunity.status === "reserved")) {
      opportunity.status = "open";
      opportunity.updatedAt = now.toISOString();
    }
  }
  event(store, deal.id, actorUserId, "refunded", reason, now, idempotencyKey);
  systemMessage(store, deal.conversationId, "The demonstration deposit was refunded in full. The recipient payout is Rs 0 and Clinova earns no fee.", now);
  for (const userId of [deal.payerUserId, deal.recipientUserId]) {
    notify(store, userId, "Deposit refunded", "The demonstration deposit was refunded in full.", dealHref(deal, userId), now);
  }
  markProcessed(store, idempotencyKey);
  return { ok: true, id: deal.id };
}

function rememberCancellation(deal: DealRecord): CancellationRequest[] {
  const history = deal.cancellationHistory ?? [];
  if (deal.cancellation) {
    const current = cancellationId(deal, deal.cancellation);
    if (!history.some((item) => cancellationId(deal, item) === current)) history.push({ ...deal.cancellation, id: current });
  }
  deal.cancellationHistory = history;
  return history;
}

function closeCancellation(
  deal: DealRecord,
  request: CancellationRequest,
  status: CancellationRequest["status"],
  actorUserId: string,
  now: Date,
): string {
  const history = rememberCancellation(deal);
  const requestId = cancellationId(deal, request);
  const closed = { ...request, id: requestId, status, resolvedAt: now.toISOString(), resolvedBy: actorUserId };
  deal.cancellation = closed;
  deal.cancellationHistory = history.map((item) => (cancellationId(deal, item) === requestId ? { ...closed } : item));
  return requestId;
}

export function cancelDeal(
  store: DemoStore,
  input: {
    dealId: string;
    actorUserId: string;
    idempotencyKey: string;
    now: Date;
    agreeFullRefund?: boolean;
    decision?: "request" | "approve" | "decline" | "withdraw";
    requestId?: string;
    authorizedSettlement?: boolean;
  },
): EngineResult {
  ensureCollections(store);
  const deal = store.deals!.find((item) => item.id === input.dealId);
  if (!deal) return { ok: false, error: "Engagement not found." };
  if (!input.authorizedSettlement && !partyOnDeal(deal, input.actorUserId)) return { ok: false, error: "Engagement not found." };
  const decision = input.decision ?? (input.agreeFullRefund ? "approve" : "request");
  if (!["request", "approve", "decline", "withdraw"].includes(decision)) return { ok: false, error: "Choose a cancellation action." };
  if (alreadyProcessed(store, input.idempotencyKey)) {
    const previous = store.dealEvents!.find((item) => item.idempotencyKey === input.idempotencyKey);
    if (!previous || previous.dealId !== deal.id || previous.actorUserId !== input.actorUserId) {
      return { ok: false, error: "This cancellation action is out of date. Reload the transaction." };
    }
    if (previous.action === "cancellation_requested") {
      const current = deal.cancellation;
      if (current?.status === "pending" && current.operationKey === input.idempotencyKey) {
        return { ok: true, id: cancellationId(deal, current) };
      }
      return { ok: false, error: "That cancellation request has already ended. Start a new request." };
    }
    if (previous.action === "cancelled" || input.authorizedSettlement) return { ok: true, id: deal.id };
    const recorded = store.operations?.find((item) => item.key === input.idempotencyKey && item.userId === input.actorUserId)?.id;
    const expectedAction = { request: "cancellation_requested", approve: "refunded", decline: "cancellation_declined", withdraw: "cancellation_withdrawn" }[decision];
    if (previous.action !== expectedAction || (recorded && input.requestId && recorded !== input.requestId)) {
      return { ok: false, error: "This cancellation action is out of date. Reload the transaction." };
    }
    return { ok: true, id: recorded || input.requestId || (deal.cancellation ? cancellationId(deal, deal.cancellation) : deal.id) };
  }
  if (deal.settled) return { ok: false, error: "This engagement is already settled." };
  if (["proposed", "agreed", "awaiting_deposit", "funding_pending"].includes(deal.status)) {
    if (input.decision && input.decision !== "request") return { ok: false, error: "No cancellation request is waiting for a decision." };
    deal.status = "cancelled";
    deal.updatedAt = input.now.toISOString();
    if (deal.bookingId) {
      const booking = store.bookings.find((item) => item.id === deal.bookingId);
      if (booking) booking.status = "cancelled";
    }
    releaseUnfundedHold(store, deal, input.now);
    event(store, deal.id, input.actorUserId, "cancelled", "Withdrawn before funding. No charge.", input.now, input.idempotencyKey);
    systemMessage(store, deal.conversationId, "The request was withdrawn before funding. No demonstration charge was made.", input.now);
    markProcessed(store, input.idempotencyKey);
    return { ok: true, id: deal.id };
  }
  if (input.authorizedSettlement) {
    return refundFundedDeal(store, deal, input.actorUserId, "Administrator authorized a full demonstration refund.", input.idempotencyKey, input.now);
  }
  if (!["funded", "in_progress", "completion_requested"].includes(deal.status) || !deal.quote) {
    return { ok: false, error: "This engagement cannot be cancelled from its current state." };
  }
  const pending = deal.cancellation?.status === "pending" ? deal.cancellation : null;
  const otherParty = otherPartyOf(deal, input.actorUserId);
  if (decision === "request") {
    if (pending) return { ok: false, error: "A cancellation request is already waiting for the other party." };
    const history = rememberCancellation(deal);
    const requestId = id("cancel");
    deal.cancellation = {
      id: requestId,
      operationKey: input.idempotencyKey,
      requestedBy: input.actorUserId,
      requestedAt: input.now.toISOString(),
      previousStatus: deal.status,
      status: "pending",
    };
    history.push({ ...deal.cancellation });
    deal.updatedAt = input.now.toISOString();
    event(store, deal.id, input.actorUserId, "cancellation_requested", "Full refund requested. The other party must approve before money moves.", input.now, input.idempotencyKey);
    systemMessage(store, deal.conversationId, "A full cancellation was requested. The deposit stays held until the other party approves or declines.", input.now);
    notify(store, otherParty, "Cancellation requested", "The other party asked to cancel. The deposit stays held until you approve, decline, or they withdraw.", dealHref(deal, otherParty), input.now);
    markProcessed(store, input.idempotencyKey);
    return { ok: true, id: requestId };
  }
  if (!pending) return { ok: false, error: "No cancellation request is waiting for a decision." };
  const pendingId = cancellationId(deal, pending);
  if (input.requestId !== undefined && input.requestId !== pendingId) {
    return { ok: false, error: "That cancellation request is no longer active. Review the current request." };
  }
  if (decision === "withdraw") {
    if (pending.requestedBy !== input.actorUserId) return { ok: false, error: "Only the person who requested cancellation can withdraw it." };
    deal.status = pending.previousStatus;
    closeCancellation(deal, pending, "withdrawn", input.actorUserId, input.now);
    deal.updatedAt = input.now.toISOString();
    event(store, deal.id, input.actorUserId, "cancellation_withdrawn", "Cancellation request withdrawn. The funded engagement continues.", input.now, input.idempotencyKey);
    systemMessage(store, deal.conversationId, "Cancellation request withdrawn. The booking remains confirmed.", input.now);
    notify(store, otherParty, "Cancellation request withdrawn", "Cancellation request withdrawn. The booking remains confirmed.", dealHref(deal, otherParty), input.now);
    markProcessed(store, input.idempotencyKey);
    return { ok: true, id: pendingId };
  }
  if (pending.requestedBy === input.actorUserId) {
    return { ok: false, error: "The person who requested cancellation cannot approve or decline it." };
  }
  if (decision === "decline") {
    deal.status = pending.previousStatus;
    closeCancellation(deal, pending, "declined", input.actorUserId, input.now);
    deal.updatedAt = input.now.toISOString();
    event(store, deal.id, input.actorUserId, "cancellation_declined", "Cancellation declined. The deposit remains held.", input.now, input.idempotencyKey);
    systemMessage(store, deal.conversationId, "The cancellation request was declined. The demonstration deposit stays held.", input.now);
    notify(store, otherParty, "Cancellation declined", "The cancellation request was declined. The deposit stays held.", dealHref(deal, otherParty), input.now);
    markProcessed(store, input.idempotencyKey);
    return { ok: true, id: pendingId };
  }
  const refunded = refundFundedDeal(
    store,
    deal,
    input.actorUserId,
    "The other party approved a full cancellation. The deposit, including fees, was returned.",
    input.idempotencyKey,
    input.now,
  );
  return refunded.ok ? { ok: true, id: pendingId } : refunded;
}

export function openDispute(
  store: DemoStore,
  input: { dealId: string; actorUserId: string; reason: string; now: Date },
): EngineResult {
  const deal = store.deals?.find((item) => item.id === input.dealId);
  if (!deal || !partyOnDeal(deal, input.actorUserId)) return { ok: false, error: "Engagement not found." };
  if (!["funded", "in_progress", "completion_requested"].includes(deal.status)) {
    return { ok: false, error: "A dispute can be opened only while a funded engagement is unresolved." };
  }
  if (/patient|cnic/i.test(input.reason)) return { ok: false, error: "Do not include patient details in a dispute." };
  deal.status = "disputed";
  deal.updatedAt = input.now.toISOString();
  if (deal.quote) {
    ledger(store, { dealId: deal.id, userId: deal.payerUserId, bucket: "disputed", amountPaisa: deal.quote.depositPaisa, label: "Deposit frozen by dispute" }, input.now);
  }
  store.disputes ??= [];
  store.disputes.push({
    id: id("dispute"),
    subject: input.reason.trim().slice(0, 180) || "Demonstration dispute",
    bookingId: deal.bookingId,
    dealId: deal.id,
    status: "open",
    notes: input.reason.trim().slice(0, 500),
    createdAt: input.now.toISOString(),
  });
  event(store, deal.id, input.actorUserId, "disputed", "Dispute opened. Auto-release is frozen.", input.now);
  systemMessage(store, deal.conversationId, "A dispute is open. The demonstration payment stays frozen.", input.now);
  return { ok: true, id: deal.id };
}

export function resolveDispute(
  store: DemoStore,
  input: {
    dealId: string;
    actorUserId: string;
    resolution: "release" | "refund" | "partial";
    earnedBasePaisa?: number;
    note: string;
    idempotencyKey: string;
    now: Date;
  },
): EngineResult {
  ensureCollections(store);
  const admin = store.users.find((item) => item.id === input.actorUserId);
  if (!admin?.roles.includes("admin")) return { ok: false, error: "Only the demonstration administrator can resolve a dispute." };
  if (alreadyProcessed(store, input.idempotencyKey)) return { ok: true, id: input.dealId };
  if (!input.note.trim()) return { ok: false, error: "A resolution note is required." };
  const deal = store.deals!.find((item) => item.id === input.dealId);
  if (!deal || deal.status !== "disputed" || !deal.quote || deal.settled) {
    return { ok: false, error: "This dispute is not open." };
  }
  if (deal.cancellation?.status === "pending" && input.resolution !== "refund") {
    closeCancellation(deal, deal.cancellation, "declined", input.actorUserId, input.now);
  }
  if (input.resolution === "release") {
    deal.status = "completion_requested";
    const released = releaseDeal(store, {
      dealId: deal.id,
      actorUserId: input.actorUserId,
      idempotencyKey: input.idempotencyKey,
      now: input.now,
    });
    if (released.ok) {
      event(store, deal.id, input.actorUserId, "dispute_released", input.note.trim(), input.now);
    }
    return released;
  }
  if (input.resolution === "refund") {
    deal.status = "funded";
    deal.settled = false;
    const cancelled = cancelDeal(store, {
      dealId: deal.id,
      actorUserId: input.actorUserId,
      idempotencyKey: input.idempotencyKey,
      now: input.now,
      authorizedSettlement: true,
    });
    if (cancelled.ok) event(store, deal.id, input.actorUserId, "dispute_refunded", input.note.trim(), input.now);
    return cancelled;
  }
  const partial = quotePartialSettlement(deal.quote, input.earnedBasePaisa ?? -1);
  if (!partial || partial.earnedBasePaisa <= 0) return { ok: false, error: "Enter an earned amount between zero and the original base." };
  deal.status = "partially_settled";
  deal.settled = true;
  deal.updatedAt = input.now.toISOString();
  deal.settlement = {
    earnedBasePaisa: partial.earnedBasePaisa,
    refundPaisa: partial.refundPaisa,
    payoutPaisa: partial.payoutPaisa,
    platformFeePaisa: partial.platformFeePaisa,
  };
  ledger(store, { dealId: deal.id, userId: deal.payerUserId, bucket: "held", amountPaisa: -deal.quote.depositPaisa, label: "Held deposit settled" }, input.now);
  ledger(store, { dealId: deal.id, userId: deal.payerUserId, bucket: "refunded", amountPaisa: partial.refundPaisa, label: "Partial demonstration refund" }, input.now);
  ledger(store, { dealId: deal.id, userId: deal.recipientUserId, bucket: "available", amountPaisa: partial.payoutPaisa, label: "Partial available payout" }, input.now);
  ledger(store, { dealId: deal.id, userId: deal.recipientUserId, bucket: "released", amountPaisa: partial.payoutPaisa, label: "Partial released payout" }, input.now);
  if (deal.bookingId) {
    const booking = store.bookings.find((item) => item.id === deal.bookingId);
    if (booking) booking.status = "completed";
  }
  ledger(store, { dealId: deal.id, bucket: "platform_fees", amountPaisa: partial.platformFeePaisa, label: "Clinova fees on the earned amount" }, input.now);
  const dispute = store.disputes?.find((item) => item.dealId === deal.id && item.status !== "resolved");
  if (dispute) {
    dispute.status = "resolved";
    dispute.notes = `${dispute.notes}\n${input.note.trim()}`;
  }
  event(store, deal.id, input.actorUserId, "partially_settled", input.note.trim(), input.now, input.idempotencyKey);
  systemMessage(store, deal.conversationId, "The dispute was partially settled in the demonstration ledger.", input.now);
  for (const userId of [deal.payerUserId, deal.recipientUserId]) {
    notify(store, userId, "Dispute partially settled", "The dispute was partially settled in the demonstration ledger.", dealHref(deal, userId), input.now);
  }
  markProcessed(store, input.idempotencyKey);
  return { ok: true, id: deal.id };
}

export function withdrawAvailable(
  store: DemoStore,
  input: { userId: string; amountPaisa: number; idempotencyKey: string; now: Date },
): EngineResult {
  ensureCollections(store);
  if (alreadyProcessed(store, input.idempotencyKey)) return { ok: true };
  if (!Number.isSafeInteger(input.amountPaisa) || input.amountPaisa <= 0) {
    return { ok: false, error: "Enter a withdrawal greater than zero." };
  }
  const available = availableBalance(store, input.userId);
  if (input.amountPaisa > available) return { ok: false, error: "Withdrawals can use available balance only. Held amounts are not spendable." };
  ledger(store, { userId: input.userId, bucket: "available", amountPaisa: -input.amountPaisa, label: "Simulated withdrawal" }, input.now);
  ledger(store, { userId: input.userId, bucket: "withdrawn", amountPaisa: input.amountPaisa, label: "Simulated withdrawal recorded" }, input.now);
  store.withdrawals!.push({
    id: id("wd"),
    userId: input.userId,
    amountPaisa: input.amountPaisa,
    status: "completed",
    createdAt: input.now.toISOString(),
  });
  markProcessed(store, input.idempotencyKey);
  return { ok: true };
}

export function availableBalance(store: DemoStore, userId: string): number {
  return (store.ledger ?? [])
    .filter((item) => item.userId === userId && item.bucket === "available")
    .reduce((sum, item) => sum + item.amountPaisa, 0);
}

function expireDeal(store: DemoStore, deal: DealRecord, now: Date, reason: string): void {
  if (deal.settled || ["funded", "in_progress", "completion_requested", "released", "refunded", "partially_settled", "disputed"].includes(deal.status)) {
    return;
  }
  deal.status = "cancelled";
  deal.updatedAt = now.toISOString();
  if (deal.bookingId) {
    const booking = store.bookings.find((item) => item.id === deal.bookingId);
    if (booking && booking.status !== "completed") booking.status = "cancelled";
  }
  releaseUnfundedHold(store, deal, now);
  event(store, deal.id, "system", "expired", reason, now);
  systemMessage(store, deal.conversationId, reason, now);
}

export function reconcileDeals(store: DemoStore, now: Date): boolean {
  ensureCollections(store);
  let changed = false;
  for (const offer of store.offers!) {
    if (offer.status === "active" && new Date(offer.expiresAt).getTime() <= now.getTime()) {
      offer.status = "expired";
      changed = true;
      const deal = store.deals!.find((item) => item.id === offer.dealId);
      if (deal && deal.activeOfferId === offer.id && deal.status === "proposed") {
        deal.activeOfferId = undefined;
        systemMessage(store, deal.conversationId, "The active offer expired.", now);
      }
    }
  }
  for (const deal of store.deals!) {
    const fundingDeadlinePassed = now.getTime() >= new Date(deal.fundingDeadlineAt).getTime();
    const sessionStarted = now.getTime() >= new Date(deal.sessionStartAt).getTime();
    if (["awaiting_deposit", "funding_pending"].includes(deal.status) && fundingDeadlinePassed) {
      expireDeal(store, deal, now, "The unfunded hold expired and the slot was released.");
      changed = true;
    } else if (["proposed", "agreed"].includes(deal.status) && sessionStarted) {
      expireDeal(store, deal, now, "The session started before these terms were funded.");
      changed = true;
    }
    if (
      deal.status === "completion_requested" &&
      deal.autoReleaseAt &&
      now.getTime() >= new Date(deal.autoReleaseAt).getTime()
    ) {
      const released = releaseDeal(store, {
        dealId: deal.id,
        actorUserId: "system",
        idempotencyKey: `auto-release:${deal.id}`,
        now,
        automatic: true,
      });
      if (released.ok) changed = true;
    }
  }
  return changed;
}

export function markConversationRead(store: DemoStore, conversationId: string, userId: string): void {
  for (const message of store.messages) {
    if (message.conversationId === conversationId && !message.readBy.includes(userId)) {
      message.readBy.push(userId);
    }
  }
}

export function reportConversation(
  store: DemoStore,
  input: { conversationId: string; userId: string; reason: string; now: Date },
): EngineResult {
  ensureCollections(store);
  const conversation = store.conversations.find((item) => item.id === input.conversationId);
  if (!conversation || !conversation.participantIds.includes(input.userId)) {
    return { ok: false, error: "Conversation not found." };
  }
  if (/patient|cnic/i.test(input.reason)) return { ok: false, error: "Do not include patient details in a report." };
  let safety = store.conversationSafety!.find(
    (item) => item.conversationId === input.conversationId && item.userId === input.userId,
  );
  if (!safety) {
    safety = { conversationId: input.conversationId, userId: input.userId, blockedUserIds: [], reported: false };
    store.conversationSafety!.push(safety);
  }
  safety.reported = true;
  store.complaints ??= [];
  if (store.complaints.length >= DEMO_LIMITS.complaintsTotal) {
    return { ok: false, error: "This demonstration has reached its report limit." };
  }
  store.complaints.push({
    id: id("complaint"),
    subject: "Demonstration conversation report",
    submittedBy: input.userId,
    relatedEntityType: "conversation",
    relatedEntityId: input.conversationId,
    status: "open",
    notes: input.reason.trim().slice(0, 400) || "Reported from Messages.",
    createdAt: input.now.toISOString(),
  });
  systemMessage(store, conversation.id, "This conversation was reported. Dispute and payment records stay available.", input.now);
  return { ok: true };
}

export function removeOwnAttachment(
  store: DemoStore,
  input: { messageId: string; userId: string },
): EngineResult {
  const message = store.messages.find((item) => item.id === input.messageId);
  if (!message || message.senderId !== input.userId || message.kind !== "attachment") {
    return { ok: false, error: "You can remove only your own demonstration attachment." };
  }
  message.kind = "text";
  message.body = "Demonstration attachment removed.";
  message.attachment = undefined;
  return { ok: true };
}

export function setConversationBlock(
  store: DemoStore,
  input: { conversationId: string; userId: string; blockedUserId: string; blocked: boolean; now: Date },
): EngineResult {
  ensureCollections(store);
  const conversation = store.conversations.find((item) => item.id === input.conversationId);
  if (!conversation || !conversation.participantIds.includes(input.userId)) {
    return { ok: false, error: "Conversation not found." };
  }
  let safety = store.conversationSafety!.find(
    (item) => item.conversationId === input.conversationId && item.userId === input.userId,
  );
  if (!safety) {
    safety = { conversationId: input.conversationId, userId: input.userId, blockedUserIds: [], reported: false };
    store.conversationSafety!.push(safety);
  }
  if (input.blocked && !safety.blockedUserIds.includes(input.blockedUserId)) safety.blockedUserIds.push(input.blockedUserId);
  if (!input.blocked) safety.blockedUserIds = safety.blockedUserIds.filter((item) => item !== input.blockedUserId);
  systemMessage(store, conversation.id, input.blocked ? "A participant blocked further messages in this demonstration thread." : "The block was removed.", input.now);
  return { ok: true };
}
