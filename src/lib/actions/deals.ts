"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import {
  attachDemoFile,
  cancelDeal,
  ensureConversation,
  fundDeal,
  markConversationRead,
  openDispute,
  releaseDeal,
  requestCompletion,
  resolveDispute,
  respondToOffer,
  sendOffer,
  removeOwnAttachment,
  reportConversation,
  setConversationBlock,
  startDeal,
  withdrawAvailable,
} from "@/lib/deals/engine";
import { getDemoStore, updateDemoStore } from "@/lib/demo/store";
import { findOperation, recordOperation } from "@/lib/network/operations";
import { cancellationId } from "@/lib/deals/types";
import { marketplaceNow, setDemoClock } from "@/lib/marketplace/clock";
import { isOffPlatformPaymentRequest, PAYMENT_REQUEST_BLOCKED } from "@/lib/messages/safety";
import { rupeesToPaisa } from "@/lib/money/settlement";

export type DealActionResult = { success: boolean; error?: string; id?: string };

function refreshDeals() {
  revalidatePath("/dashboard/practitioner/messages");
  revalidatePath("/dashboard/clinic/messages");
  revalidatePath("/dashboard/practitioner/payments");
  revalidatePath("/dashboard/clinic/payments");
  revalidatePath("/dashboard/practitioner/bookings");
  revalidatePath("/dashboard/clinic/bookings");
  revalidatePath("/dashboard/admin/payments");
  revalidatePath("/dashboard/clinic");
  revalidatePath("/dashboard/practitioner");
  revalidatePath("/dashboard/clinic/assignments");
}

function refreshDeal(dealId: string) {
  refreshDeals();
  revalidatePath(`/dashboard/clinic/payments/${dealId}`);
  revalidatePath(`/dashboard/practitioner/payments/${dealId}`);
}

export async function openConversation(input: {
  otherUserId: string;
  subject: string;
  contextType: "inquiry" | "opportunity" | "application" | "booking" | "invitation";
  contextId: string;
}): Promise<DealActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Please sign in." };
  if (session.userId === input.otherUserId) return { success: false, error: "Choose the other party." };
  if (isOffPlatformPaymentRequest(input.subject)) return { success: false, error: PAYMENT_REQUEST_BLOCKED };
  let conversationId = "";
  await updateDemoStore((store) => {
    const conversation = ensureConversation(store, {
      participantIds: [session.userId, input.otherUserId],
      subject: input.subject,
      contextType: input.contextType,
      contextId: input.contextId,
      now: marketplaceNow(),
    });
    if (!conversation) return;
    conversationId = conversation.id;
  });
  refreshDeals();
  if (!conversationId) return { success: false, error: "This demonstration has reached its conversation limit." };
  return { success: true, id: conversationId };
}

export async function markThreadRead(conversationId: string): Promise<DealActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  const current = await getDemoStore();
  const conversation = current.conversations.find((item) => item.id === conversationId);
  if (!conversation?.participantIds.includes(session.userId)) return { success: false, error: "Conversation not found." };
  const unread = current.messages.some((item) => item.conversationId === conversationId && !item.readBy.includes(session.userId));
  if (!unread) return { success: true };
  await updateDemoStore((store) => {
    markConversationRead(store, conversationId, session.userId);
  });
  revalidatePath("/dashboard/practitioner/messages");
  revalidatePath("/dashboard/clinic/messages");
  return { success: true };
}

export async function sendOfferAction(input: {
  dealId: string;
  amountRupees: number;
  startAt: string;
  endAt: string;
  terms: string;
}): Promise<DealActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  const paisa = rupeesToPaisa(input.amountRupees);
  if (!paisa) return { success: false, error: "Enter a fixed price greater than zero." };
  let error: string | undefined;
  let offerId: string | undefined;
  await updateDemoStore((store) => {
    const deal = store.deals?.find((item) => item.id === input.dealId);
    const current = store.offers?.find((item) => item.id === deal?.activeOfferId) || store.offers?.find((item) => item.id === deal?.agreedOfferId);
    const result = sendOffer(store, {
      dealId: input.dealId,
      senderUserId: session.userId,
      basePaisa: paisa,
      startAt: input.startAt,
      endAt: input.endAt,
      extras: current?.extras || [],
      terms: input.terms,
      now: marketplaceNow(),
    });
    if (!result.ok) error = result.error;
    else offerId = result.id;
  });
  refreshDeals();
  return error ? { success: false, error } : { success: true, id: offerId };
}

export async function respondToOfferAction(
  offerId: string,
  decision: "accepted" | "declined" | "withdrawn",
): Promise<DealActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  let error: string | undefined;
  await updateDemoStore((store) => {
    const result = respondToOffer(store, { offerId, actorUserId: session.userId, decision, now: marketplaceNow() });
    if (!result.ok) error = result.error;
  });
  refreshDeals();
  return error ? { success: false, error } : { success: true };
}

export async function fundDealAction(input: {
  dealId: string;
  amountPaisa: number;
  outcome: "succeeded" | "failed" | "cancelled" | "pending";
  idempotencyKey: string;
}): Promise<DealActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  let error: string | undefined;
  await updateDemoStore((store) => {
    const result = fundDeal(store, {
      dealId: input.dealId,
      actorUserId: session.userId,
      amountPaisa: input.amountPaisa,
      outcome: input.outcome,
      idempotencyKey: input.idempotencyKey,
      now: marketplaceNow(),
    });
    if (!result.ok) error = result.error;
    else recordOperation(store, session.userId, input.idempotencyKey, result.id);
  });
  refreshDeal(input.dealId);
  return error ? { success: false, error } : { success: true, id: input.dealId };
}

export async function startDealAction(dealId: string): Promise<DealActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  let error: string | undefined;
  await updateDemoStore((store) => {
    const result = startDeal(store, { dealId, actorUserId: session.userId, now: marketplaceNow() });
    if (!result.ok) error = result.error;
  });
  refreshDeal(dealId);
  return error ? { success: false, error } : { success: true };
}

export async function requestCompletionAction(dealId: string, note: string): Promise<DealActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  let error: string | undefined;
  await updateDemoStore((store) => {
    const result = requestCompletion(store, { dealId, actorUserId: session.userId, note, now: marketplaceNow() });
    if (!result.ok) error = result.error;
  });
  refreshDeal(dealId);
  return error ? { success: false, error } : { success: true };
}

export async function releaseDealAction(dealId: string, idempotencyKey: string): Promise<DealActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  let error: string | undefined;
  await updateDemoStore((store) => {
    const result = releaseDeal(store, {
      dealId,
      actorUserId: session.userId,
      idempotencyKey,
      now: marketplaceNow(),
    });
    if (!result.ok) error = result.error;
    else recordOperation(store, session.userId, idempotencyKey, result.id);
  });
  refreshDeal(dealId);
  return error ? { success: false, error } : { success: true, id: dealId };
}

export async function cancelDealAction(
  dealId: string,
  agreeFullRefund: boolean,
  idempotencyKey: string,
  decision?: "request" | "approve" | "decline" | "withdraw",
  requestId?: string,
): Promise<DealActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Your session has ended. Sign in again." };
  if (!idempotencyKey || idempotencyKey.length > 200) return { success: false, error: "Reload the transaction and try again." };
  const action = decision ?? (agreeFullRefund ? "approve" : "request");
  if (action !== "request" && !requestId) {
    return { success: false, error: "This cancellation view is out of date. Reload the transaction." };
  }
  let outcome: DealActionResult = { success: false, error: "The cancellation could not be saved." };
  await updateDemoStore((store) => {
    const previous = findOperation(store, session.userId, idempotencyKey);
    const result = cancelDeal(store, {
      dealId,
      actorUserId: session.userId,
      agreeFullRefund,
      decision,
      requestId,
      idempotencyKey,
      now: marketplaceNow(),
    });
    if (!result.ok) {
      outcome = { success: false, error: result.error };
      return;
    }
    const deal = store.deals!.find((item) => item.id === dealId)!;
    const saved = deal.cancellation;
    const expected = { request: "pending", approve: "approved", decline: "declined", withdraw: "withdrawn" }[action];
    const confirmed =
      (!decision && deal.status === "cancelled") ||
      (saved !== undefined && cancellationId(deal, saved) === result.id && saved.status === expected) ||
      (previous !== undefined && previous.id === result.id && action !== "request");
    if (!confirmed) {
      outcome = { success: false, error: "The cancellation was not saved. Reload the transaction and try again." };
      return;
    }
    recordOperation(store, session.userId, idempotencyKey, result.id);
    outcome = { success: true, id: result.id };
  });
  refreshDeal(dealId);
  return outcome;
}

export async function disputeDealAction(dealId: string, reason: string): Promise<DealActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  let error: string | undefined;
  await updateDemoStore((store) => {
    const result = openDispute(store, { dealId, actorUserId: session.userId, reason, now: marketplaceNow() });
    if (!result.ok) error = result.error;
  });
  refreshDeal(dealId);
  return error ? { success: false, error } : { success: true };
}

export async function resolveDisputeAction(input: {
  dealId: string;
  resolution: "release" | "refund" | "partial";
  earnedRupees?: number;
  note: string;
}): Promise<DealActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  const earned = input.earnedRupees ? rupeesToPaisa(input.earnedRupees) : undefined;
  let error: string | undefined;
  await updateDemoStore((store) => {
    const result = resolveDispute(store, {
      dealId: input.dealId,
      actorUserId: session.userId,
      resolution: input.resolution,
      earnedBasePaisa: earned ?? undefined,
      note: input.note,
      idempotencyKey: `resolve:${input.dealId}:${input.resolution}`,
      now: marketplaceNow(),
    });
    if (!result.ok) error = result.error;
  });
  refreshDeals();
  return error ? { success: false, error } : { success: true };
}

export async function withdrawAction(amountRupees: number, idempotencyKey: string): Promise<DealActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  const paisa = rupeesToPaisa(amountRupees);
  if (!paisa) return { success: false, error: "Enter a withdrawal greater than zero." };
  let error: string | undefined;
  await updateDemoStore((store) => {
    const result = withdrawAvailable(store, {
      userId: session.userId,
      amountPaisa: paisa,
      idempotencyKey,
      now: marketplaceNow(),
    });
    if (!result.ok) error = result.error;
    else recordOperation(store, session.userId, idempotencyKey);
  });
  refreshDeals();
  return error ? { success: false, error } : { success: true };
}

export async function attachDemoFileAction(input: {
  conversationId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}): Promise<DealActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  let error: string | undefined;
  await updateDemoStore((store) => {
    const result = attachDemoFile(store, { ...input, senderId: session.userId, now: marketplaceNow() });
    if (!result.ok) error = result.error;
  });
  refreshDeals();
  return error ? { success: false, error } : { success: true };
}

export async function reportConversationAction(conversationId: string, reason: string): Promise<DealActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  let error: string | undefined;
  await updateDemoStore((store) => {
    const result = reportConversation(store, { conversationId, userId: session.userId, reason, now: marketplaceNow() });
    if (!result.ok) error = result.error;
  });
  refreshDeals();
  return error ? { success: false, error } : { success: true };
}

export async function removeAttachmentAction(messageId: string): Promise<DealActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  let error: string | undefined;
  await updateDemoStore((store) => {
    const result = removeOwnAttachment(store, { messageId, userId: session.userId });
    if (!result.ok) error = result.error;
  });
  refreshDeals();
  return error ? { success: false, error } : { success: true };
}

export async function blockConversationAction(conversationId: string, blockedUserId: string, blocked: boolean): Promise<DealActionResult> {
  const session = await getSession();
  if (!session) return { success: false, error: "Unauthorized" };
  let error: string | undefined;
  await updateDemoStore((store) => {
    const result = setConversationBlock(store, {
      conversationId,
      userId: session.userId,
      blockedUserId,
      blocked,
      now: marketplaceNow(),
    });
    if (!result.ok) error = result.error;
  });
  refreshDeals();
  return error ? { success: false, error } : { success: true };
}

export async function setDemoClockAction(iso: string): Promise<DealActionResult> {
  const session = await getSession();
  if (!session?.roles.includes("admin")) return { success: false, error: "Only the demonstration administrator can set the demo clock." };
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return { success: false, error: "Enter a valid demo time." };
  await updateDemoStore((store) => {
    store.demoNowIso = parsed.toISOString();
    setDemoClock(store.demoNowIso);
  });
  refreshDeals();
  return { success: true };
}

export async function loadDealBundle(dealId: string) {
  const session = await getSession();
  if (!session) return null;
  const store = await getDemoStore();
  const deal = store.deals?.find((item) => item.id === dealId);
  if (!deal) return null;
  const admin = session.roles.includes("admin");
  if (!admin && deal.clinicOwnerUserId !== session.userId && deal.practitionerUserId !== session.userId) return null;
  return {
    deal,
    offers: (store.offers ?? []).filter((item) => item.dealId === dealId),
    events: (store.dealEvents ?? []).filter((item) => item.dealId === dealId),
    attempts: (store.paymentAttempts ?? []).filter((item) => item.dealId === dealId),
  };
}
