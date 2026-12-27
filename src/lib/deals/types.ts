import type { SettlementQuote } from "@/lib/money/settlement";

export type DealKind = "assignment" | "rental";

export type DealStatus =
  | "proposed"
  | "agreed"
  | "awaiting_deposit"
  | "funding_pending"
  | "funded"
  | "in_progress"
  | "completion_requested"
  | "released"
  | "cancelled"
  | "refunded"
  | "disputed"
  | "partially_settled";

export type OfferStatus = "active" | "accepted" | "declined" | "withdrawn" | "superseded" | "expired";

export type ConversationContextType = "inquiry" | "opportunity" | "application" | "booking" | "invitation";

export interface DealOffer {
  id: string;
  dealId: string;
  version: number;
  senderUserId: string;
  status: OfferStatus;
  basePaisa: number;
  startAt: string;
  endAt: string;
  resourceId?: string;
  location: string;
  serviceOrResource: string;
  extras: string[];
  terms: string;
  createdAt: string;
  expiresAt: string;
}

export interface CancellationRequest {
  id?: string;
  operationKey?: string;
  requestedBy: string;
  requestedAt: string;
  previousStatus: DealStatus;
  status: "pending" | "declined" | "withdrawn" | "approved";
  resolvedAt?: string;
  resolvedBy?: string;
}

export function cancellationId(deal: DealRecord, request: CancellationRequest): string {
  return request.id || `cancel-${deal.id}-${request.requestedAt}`;
}

export interface DealRecord {
  id: string;
  kind: DealKind;
  status: DealStatus;
  clinicId: string;
  clinicOwnerUserId: string;
  practitionerId: string;
  practitionerUserId: string;
  payerUserId: string;
  recipientUserId: string;
  opportunityId?: string;
  applicationId?: string;
  bookingId?: string;
  resourceId?: string;
  conversationId: string;
  activeOfferId?: string;
  agreedOfferId?: string;
  quote?: SettlementQuote;
  fundingDeadlineAt: string;
  sessionStartAt: string;
  sessionEndAt: string;
  completionRequestedAt?: string;
  autoReleaseAt?: string;
  completionNote?: string;
  settled: boolean;
  cancellationPolicy: string;
  cancellation?: CancellationRequest;
  cancellationHistory?: CancellationRequest[];
  settlement?: {
    earnedBasePaisa: number;
    refundPaisa: number;
    payoutPaisa: number;
    platformFeePaisa: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface DealEvent {
  id: string;
  dealId: string;
  actorUserId: string;
  action: string;
  reason: string;
  createdAt: string;
  idempotencyKey?: string;
}

export type LedgerBucket =
  | "awaiting_funding"
  | "held"
  | "available"
  | "released"
  | "refunded"
  | "disputed"
  | "withdrawn"
  | "platform_fees";

export interface LedgerEntry {
  id: string;
  dealId?: string;
  userId?: string;
  bucket: LedgerBucket;
  amountPaisa: number;
  label: string;
  createdAt: string;
}

export interface PaymentAttempt {
  id: string;
  dealId: string;
  payerUserId: string;
  amountPaisa: number;
  status: "pending" | "succeeded" | "failed" | "cancelled" | "reversed";
  idempotencyKey: string;
  createdAt: string;
}

export interface WithdrawalRecord {
  id: string;
  userId: string;
  amountPaisa: number;
  status: "completed";
  createdAt: string;
}

export interface ConversationSafety {
  conversationId: string;
  userId: string;
  blockedUserIds: string[];
  reported: boolean;
}

export const DEAL_STATUS_LABELS: Record<DealStatus, string> = {
  proposed: "Proposed",
  agreed: "Agreed",
  awaiting_deposit: "Awaiting deposit",
  funding_pending: "Funding pending",
  funded: "Funded and confirmed",
  in_progress: "In progress",
  completion_requested: "Completion requested",
  released: "Released",
  cancelled: "Cancelled",
  refunded: "Refunded",
  disputed: "Disputed",
  partially_settled: "Partially settled",
};

export const AUTO_RELEASE_HOURS = 48;
export const OFFER_LIFETIME_HOURS = 48;
export const DEMO_MONEY_NOTICE = "Demo only. No real money moves and no messages leave this demo.";
