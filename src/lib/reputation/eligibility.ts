import { REVIEW_TEXT_LIMIT, REVIEW_WINDOW_DAYS } from "@/lib/reputation/config";
import { counterpartReview, reviewWindowEndsAt } from "@/lib/reputation/engine";
import type {
  MarketplaceEngagement,
  MarketplaceReview,
  ReviewTarget,
  WouldWorkAgain,
} from "@/lib/reputation/types";

export type ReviewDraft = {
  engagementId: string;
  categories: Record<string, number | "na">;
  overall: number;
  wouldWorkAgain: WouldWorkAgain;
  comment: string;
  improvement: string;
  tags: string[];
};

export function eligibilityError(input: {
  engagement: MarketplaceEngagement | undefined;
  reviewerUserId: string;
  reviewerRole: ReviewTarget;
  reviews: MarketplaceReview[];
  now?: Date;
  editingReviewId?: string;
}): string | null {
  const now = input.now ?? new Date();
  const engagement = input.engagement;
  if (!engagement) return "This engagement could not be found.";
  if (engagement.status !== "completed" || !engagement.completedAt) {
    return "Only completed engagements can receive a review.";
  }
  const isPractitioner = input.reviewerUserId === engagement.practitionerUserId;
  const isClinic = input.reviewerUserId === engagement.clinicOwnerUserId;
  if (input.reviewerRole === "practitioner" && !isPractitioner) {
    return "Only the practitioner who completed this engagement can review the clinic.";
  }
  if (input.reviewerRole === "clinic" && !isClinic) {
    return "Only the clinic owner who completed this engagement can review the practitioner.";
  }
  if (engagement.practitionerUserId === engagement.clinicOwnerUserId) {
    return "You cannot review yourself or a clinic you manage.";
  }
  if (now.getTime() > reviewWindowEndsAt(engagement.completedAt).getTime()) {
    return `The ${REVIEW_WINDOW_DAYS}-day review period for this engagement has ended.`;
  }
  const existing = input.reviews.find(
    (review) =>
      review.engagementId === engagement.id &&
      review.reviewerUserId === input.reviewerUserId &&
      review.id !== input.editingReviewId,
  );
  if (existing) return "You have already submitted a review for this engagement.";
  return null;
}

export function validateDraft(draft: ReviewDraft, requiredKeys: string[]): string | null {
  if (!Number.isInteger(draft.overall) || draft.overall < 1 || draft.overall > 5) {
    return "Choose an overall experience rating from 1 to 5.";
  }
  for (const key of requiredKeys) {
    const value = draft.categories[key];
    if (value !== "na" && !(typeof value === "number" && value >= 1 && value <= 5)) {
      return "Rate each category from 1 to 5, or mark it not applicable.";
    }
  }
  if (!["yes", "no", "unsure"].includes(draft.wouldWorkAgain)) {
    return "Say whether you would work together again.";
  }
  if (draft.comment.length > REVIEW_TEXT_LIMIT || draft.improvement.length > REVIEW_TEXT_LIMIT) {
    return `Written feedback must be ${REVIEW_TEXT_LIMIT} characters or fewer.`;
  }
  return null;
}

export function reviewIsHiddenFrom(
  review: MarketplaceReview,
  viewerUserId: string,
  engagement: MarketplaceEngagement | undefined,
  reviews: MarketplaceReview[],
  now = new Date(),
): boolean {
  if (review.reviewerUserId === viewerUserId) return false;
  if (review.moderation === "removed") return true;
  if (!engagement?.completedAt) return true;
  const other = counterpartReview(review, reviews);
  const windowClosed = now.getTime() >= reviewWindowEndsAt(engagement.completedAt).getTime();
  return !(other || windowClosed);
}
