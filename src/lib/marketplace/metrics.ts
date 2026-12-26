import { summarizeReputation } from "@/lib/reputation/engine";
import type { MarketplaceEngagement, ReputationDataset, ReputationSummary, ReviewTarget } from "@/lib/reputation/types";

export type MarketplaceMetrics = ReputationSummary & {
  completedChairRentals: number;
  completedRoomRentals: number;
  completedClinicRentals: number;
  pendingEngagements: number;
  cancelledEngagements: number;
  pendingReviews: number;
};

function engagementsFor(
  engagements: MarketplaceEngagement[],
  targetType: ReviewTarget,
  targetId: string,
): MarketplaceEngagement[] {
  return engagements.filter((item) =>
    targetType === "clinic" ? item.clinicId === targetId : item.practitionerId === targetId,
  );
}

export function marketplaceMetrics(
  dataset: ReputationDataset,
  targetType: ReviewTarget,
  targetId: string,
  now = new Date(),
): MarketplaceMetrics {
  const summary = summarizeReputation(dataset, targetType, targetId, now);
  const mine = engagementsFor(dataset.engagements, targetType, targetId);
  const completed = mine.filter((item) => item.status === "completed");
  const userId =
    targetType === "clinic"
      ? dataset.engagements.find((item) => item.clinicId === targetId)?.clinicOwnerUserId
      : dataset.engagements.find((item) => item.practitionerId === targetId)?.practitionerUserId;

  const pendingReviews = mine.filter((item) => {
    if (item.status !== "completed" || !userId) return false;
    return !dataset.marketplaceReviews.some(
      (review) => review.engagementId === item.id && review.reviewerUserId === userId && review.moderation !== "removed",
    );
  }).length;

  return {
    ...summary,
    completedChairRentals: completed.filter((item) => item.kind === "chair_rental").length,
    completedRoomRentals: completed.filter((item) => item.kind === "room_rental").length,
    completedClinicRentals: completed.filter((item) => item.kind === "clinic_rental" || item.kind === "chair_rental" || item.kind === "room_rental").length,
    pendingEngagements: mine.filter((item) => item.status === "pending" || item.status === "upcoming").length,
    cancelledEngagements: mine.filter((item) => item.status === "cancelled").length,
    pendingReviews,
  };
}
