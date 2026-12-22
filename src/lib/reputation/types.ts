export type ReviewTarget = "clinic" | "practitioner";
export type WouldWorkAgain = "yes" | "no" | "unsure";
export type CategoryScore = number | "na";
export type EngagementStatus =
  | "completed"
  | "cancelled"
  | "rejected"
  | "pending"
  | "upcoming";
export type EngagementKind =
  | "clinic_rental"
  | "chair_rental"
  | "room_rental"
  | "visiting_assignment"
  | "professional_engagement";
export type ReviewModeration = "visible" | "removed";
export type ReportStatus = "submitted" | "under_review" | "resolved" | "removed" | "dismissed";

export interface MarketplaceEngagement {
  id: string;
  kind: EngagementKind;
  clinicId: string;
  practitionerId: string;
  clinicOwnerUserId: string;
  practitionerUserId: string;
  status: EngagementStatus;
  label: string;
  scheduledAt: string;
  completedAt?: string;
  cancelledBy?: "clinic" | "practitioner";
  isDemo: true;
}

export interface MarketplaceReview {
  id: string;
  engagementId: string;
  reviewerUserId: string;
  reviewerRole: ReviewTarget;
  targetType: ReviewTarget;
  targetId: string;
  categories: Record<string, CategoryScore>;
  overall: number;
  wouldWorkAgain: WouldWorkAgain;
  comment: string;
  improvement: string;
  tags: string[];
  submittedAt: string;
  updatedAt: string;
  edited: boolean;
  moderation: ReviewModeration;
  isDemo: true;
}

export interface ReviewResponse {
  id: string;
  reviewId: string;
  authorUserId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
  edited: boolean;
}

export interface ReviewReport {
  id: string;
  reviewId: string;
  responseId?: string;
  reporterUserId: string;
  reason: string;
  details: string;
  seriousSafety: boolean;
  status: ReportStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ResponseSample {
  id: string;
  entityType: ReviewTarget;
  entityId: string;
  receivedAt: string;
  respondedAt?: string;
  automated: boolean;
}

export interface BookingDecision {
  id: string;
  clinicId: string;
  practitionerId: string;
  status: "accepted" | "declined" | "pending" | "expired" | "withdrawn";
}

export interface ReputationDataset {
  engagements: MarketplaceEngagement[];
  marketplaceReviews: MarketplaceReview[];
  reviewResponses: ReviewResponse[];
  reviewReports: ReviewReport[];
  responseSamples: ResponseSample[];
  bookingDecisions: BookingDecision[];
}

export interface CategoryAverage {
  key: string;
  label: string;
  average: number | null;
  count: number;
}

export interface ReputationSummary {
  targetType: ReviewTarget;
  targetId: string;
  overall: number | null;
  reviewCount: number;
  limitedHistory: boolean;
  categories: CategoryAverage[];
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
  recommendationPercent: number | null;
  recommendationResponses: number;
  recommendationReady: boolean;
  completedEngagements: number;
  completedVisitingAssignments: number;
  uniqueCounterparts: number;
  repeatRate: number | null;
  repeatReady: boolean;
  acceptanceRate: number | null;
  acceptanceReady: boolean;
  cancellationRate: number | null;
  cancellationReady: boolean;
  responseHours: number | null;
  responseSamples: number;
  responseReady: boolean;
  badges: { id: string; label: string; criteria: string }[];
}
