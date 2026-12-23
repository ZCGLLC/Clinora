import {
  BADGE_THRESHOLDS,
  CLINIC_CATEGORIES,
  LIMITED_HISTORY_REVIEWS,
  MIN_RATE_RESPONSES,
  PRACTITIONER_CATEGORIES,
  REVIEW_WINDOW_DAYS,
} from "@/lib/reputation/config";
import type {
  BookingDecision,
  CategoryAverage,
  MarketplaceEngagement,
  MarketplaceReview,
  ReputationDataset,
  ReputationSummary,
  ResponseSample,
  ReviewTarget,
} from "@/lib/reputation/types";

export function reviewWindowEndsAt(completedAt: string): Date {
  return new Date(new Date(completedAt).getTime() + REVIEW_WINDOW_DAYS * 24 * 60 * 60 * 1000);
}

export function counterpartReview(
  review: MarketplaceReview,
  reviews: MarketplaceReview[],
): MarketplaceReview | undefined {
  return reviews.find(
    (item) =>
      item.engagementId === review.engagementId &&
      item.reviewerUserId !== review.reviewerUserId &&
      item.moderation !== "removed",
  );
}

export function isReviewPublished(
  review: MarketplaceReview,
  engagement: MarketplaceEngagement | undefined,
  reviews: MarketplaceReview[],
  now = new Date(),
): boolean {
  if (review.moderation === "removed") return false;
  if (!engagement || engagement.status !== "completed" || !engagement.completedAt) return false;
  const other = counterpartReview(review, reviews);
  const windowClosed = now.getTime() >= reviewWindowEndsAt(engagement.completedAt).getTime();
  return Boolean(other) || windowClosed;
}

export function publishedReviewsFor(
  dataset: Pick<ReputationDataset, "engagements" | "marketplaceReviews">,
  targetType: ReviewTarget,
  targetId: string,
  now = new Date(),
): MarketplaceReview[] {
  const engagements = new Map(dataset.engagements.map((item) => [item.id, item]));
  return dataset.marketplaceReviews.filter((review) => {
    if (review.targetType !== targetType || review.targetId !== targetId) return false;
    return isReviewPublished(review, engagements.get(review.engagementId), dataset.marketplaceReviews, now);
  });
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function roundOne(value: number | null): number | null {
  if (value === null || !Number.isFinite(value)) return null;
  return Math.round(value * 10) / 10;
}

function categoryAverages(
  reviews: MarketplaceReview[],
  categories: readonly { key: string; label: string }[],
): CategoryAverage[] {
  return categories.map((category) => {
    const values = reviews
      .map((review) => review.categories[category.key])
      .filter((value): value is number => typeof value === "number" && value >= 1 && value <= 5);
    return {
      key: category.key,
      label: category.label,
      average: roundOne(average(values)),
      count: values.length,
    };
  });
}

function recommendation(reviews: MarketplaceReview[]) {
  const responses = reviews.filter((review) => review.wouldWorkAgain);
  const yes = responses.filter((review) => review.wouldWorkAgain === "yes").length;
  const ready = responses.length >= MIN_RATE_RESPONSES;
  return {
    recommendationResponses: responses.length,
    recommendationReady: ready,
    recommendationPercent: ready ? Math.round((yes / responses.length) * 100) : null,
  };
}

function repeatRate(
  engagements: MarketplaceEngagement[],
  side: "clinic" | "practitioner",
  id: string,
) {
  const completed = engagements.filter(
    (item) =>
      item.status === "completed" &&
      (side === "clinic" ? item.clinicId === id : item.practitionerId === id),
  );
  const counts = new Map<string, number>();
  for (const item of completed) {
    const key = side === "clinic" ? item.practitionerId : item.clinicId;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const unique = counts.size;
  const repeated = [...counts.values()].filter((count) => count >= 2).length;
  const ready = unique >= MIN_RATE_RESPONSES;
  return {
    completedEngagements: completed.length,
    completedVisitingAssignments: completed.filter((item) => item.kind === "visiting_assignment").length,
    uniqueCounterparts: unique,
    repeatReady: ready,
    repeatRate: ready && unique > 0 ? Math.round((repeated / unique) * 100) : null,
  };
}

function acceptanceRate(decisions: BookingDecision[], clinicId: string) {
  const decided = decisions.filter(
    (item) => item.clinicId === clinicId && (item.status === "accepted" || item.status === "declined"),
  );
  const ready = decided.length >= MIN_RATE_RESPONSES;
  const accepted = decided.filter((item) => item.status === "accepted").length;
  return {
    acceptanceReady: ready,
    acceptanceRate: ready ? Math.round((accepted / decided.length) * 100) : null,
  };
}

function cancellationRate(
  engagements: MarketplaceEngagement[],
  side: "clinic" | "practitioner",
  id: string,
) {
  const eligible = engagements.filter((item) => {
    const mine = side === "clinic" ? item.clinicId === id : item.practitionerId === id;
    if (!mine) return false;
    return item.status === "completed" || item.status === "cancelled";
  });
  const cancelled = eligible.filter(
    (item) => item.status === "cancelled" && item.cancelledBy === side,
  );
  const ready = eligible.length >= MIN_RATE_RESPONSES;
  return {
    cancellationReady: ready,
    cancellationRate: ready ? Math.round((cancelled.length / eligible.length) * 100) : null,
  };
}

function responseTime(samples: ResponseSample[], entityType: ReviewTarget, entityId: string) {
  const usable = samples.filter(
    (item) =>
      item.entityType === entityType &&
      item.entityId === entityId &&
      !item.automated &&
      item.respondedAt,
  );
  const hours = usable.map(
    (item) => (new Date(item.respondedAt!).getTime() - new Date(item.receivedAt).getTime()) / 36e5,
  );
  const ready = usable.length >= MIN_RATE_RESPONSES;
  const mean = average(hours);
  return {
    responseReady: ready,
    responseSamples: usable.length,
    responseHours: ready && mean !== null ? Math.round(mean * 10) / 10 : null,
  };
}

function badgesFor(summary: Omit<ReputationSummary, "badges">, targetType: ReviewTarget) {
  const badges: ReputationSummary["badges"] = [];
  const category = (key: string) => summary.categories.find((item) => item.key === key);

  if (
    summary.overall !== null &&
    summary.overall >= BADGE_THRESHOLDS.highlyRated.minRating &&
    summary.reviewCount >= BADGE_THRESHOLDS.highlyRated.minReviews
  ) {
    badges.push({
      id: "highly-rated",
      label: targetType === "clinic" ? "Highly Rated Clinic" : "Highly Rated Professional",
      criteria: `At least ${BADGE_THRESHOLDS.highlyRated.minRating} overall from ${BADGE_THRESHOLDS.highlyRated.minReviews} published reviews.`,
    });
  }
  if (
    summary.repeatRate !== null &&
    summary.repeatRate >= BADGE_THRESHOLDS.frequentlyRebooked.minRepeatRate &&
    summary.completedEngagements >= BADGE_THRESHOLDS.frequentlyRebooked.minEngagements
  ) {
    badges.push({
      id: "rebooked",
      label: "Frequently Rebooked",
      criteria: `At least ${BADGE_THRESHOLDS.frequentlyRebooked.minRepeatRate}% repeat engagement and ${BADGE_THRESHOLDS.frequentlyRebooked.minEngagements} completed engagements.`,
    });
  }
  const communication = category("communication");
  if (
    communication?.average !== null &&
    communication &&
    communication.average !== null &&
    communication.average >= BADGE_THRESHOLDS.communication.minRating &&
    communication.count >= BADGE_THRESHOLDS.communication.minReviews
  ) {
    badges.push({
      id: "communication",
      label: "Excellent Communication",
      criteria: `Communication average of at least ${BADGE_THRESHOLDS.communication.minRating} from ${BADGE_THRESHOLDS.communication.minReviews} applicable reviews.`,
    });
  }
  if (targetType === "clinic") {
    const equipment = category("equipment");
    const staff = category("staff");
    if (
      equipment?.average !== null &&
      equipment &&
      equipment.average !== null &&
      equipment.average >= BADGE_THRESHOLDS.clinicFacilities.minRating &&
      equipment.count >= BADGE_THRESHOLDS.clinicFacilities.minReviews
    ) {
      badges.push({
        id: "facilities",
        label: "Excellent Facilities",
        criteria: `Equipment average of at least ${BADGE_THRESHOLDS.clinicFacilities.minRating} from ${BADGE_THRESHOLDS.clinicFacilities.minReviews} applicable reviews.`,
      });
    }
    if (
      staff?.average !== null &&
      staff &&
      staff.average !== null &&
      staff.average >= BADGE_THRESHOLDS.clinicStaff.minRating &&
      staff.count >= BADGE_THRESHOLDS.clinicStaff.minReviews
    ) {
      badges.push({
        id: "staff",
        label: "Outstanding Staff Support",
        criteria: `Staff professionalism of at least ${BADGE_THRESHOLDS.clinicStaff.minRating} from ${BADGE_THRESHOLDS.clinicStaff.minReviews} applicable reviews.`,
      });
    }
    if (
      summary.responseHours !== null &&
      summary.responseHours <= BADGE_THRESHOLDS.clinicResponsive.maxHours &&
      summary.responseSamples >= BADGE_THRESHOLDS.clinicResponsive.minSamples
    ) {
      badges.push({
        id: "responsive",
        label: "Responsive Clinic",
        criteria: `Average first response within ${BADGE_THRESHOLDS.clinicResponsive.maxHours} hours across at least ${BADGE_THRESHOLDS.clinicResponsive.minSamples} inquiries.`,
      });
    }
  } else {
    const reliability = category("reliability");
    const punctuality = category("punctuality");
    if (
      reliability?.average !== null &&
      reliability &&
      reliability.average !== null &&
      reliability.average >= BADGE_THRESHOLDS.practitionerReliable.minRating &&
      reliability.count >= BADGE_THRESHOLDS.practitionerReliable.minReviews
    ) {
      badges.push({
        id: "reliable",
        label: "Reliable Professional",
        criteria: `Reliability average of at least ${BADGE_THRESHOLDS.practitionerReliable.minRating} from ${BADGE_THRESHOLDS.practitionerReliable.minReviews} applicable reviews.`,
      });
    }
    if (
      punctuality?.average !== null &&
      punctuality &&
      punctuality.average !== null &&
      punctuality.average >= BADGE_THRESHOLDS.practitionerPunctual.minRating &&
      punctuality.count >= BADGE_THRESHOLDS.practitionerPunctual.minReviews
    ) {
      badges.push({
        id: "punctual",
        label: "Consistently Punctual",
        criteria: `Punctuality average of at least ${BADGE_THRESHOLDS.practitionerPunctual.minRating} from ${BADGE_THRESHOLDS.practitionerPunctual.minReviews} applicable reviews.`,
      });
    }
  }
  return badges;
}

export function summarizeReputation(
  dataset: ReputationDataset,
  targetType: ReviewTarget,
  targetId: string,
  now = new Date(),
): ReputationSummary {
  const reviews = publishedReviewsFor(dataset, targetType, targetId, now);
  const overall = roundOne(average(reviews.map((review) => review.overall)));
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as Record<1 | 2 | 3 | 4 | 5, number>;
  for (const review of reviews) {
    const star = Math.min(5, Math.max(1, Math.round(review.overall))) as 1 | 2 | 3 | 4 | 5;
    distribution[star] += 1;
  }
  const categories = categoryAverages(
    reviews,
    targetType === "clinic" ? CLINIC_CATEGORIES : PRACTITIONER_CATEGORIES,
  );
  const repeat = repeatRate(dataset.engagements, targetType, targetId);
  const acceptance =
    targetType === "clinic"
      ? acceptanceRate(dataset.bookingDecisions, targetId)
      : { acceptanceRate: null, acceptanceReady: false };
  const cancellation = cancellationRate(dataset.engagements, targetType, targetId);
  const response = responseTime(dataset.responseSamples, targetType, targetId);
  const base: Omit<ReputationSummary, "badges"> = {
    targetType,
    targetId,
    overall: reviews.length === 0 ? null : overall,
    reviewCount: reviews.length,
    limitedHistory: reviews.length < LIMITED_HISTORY_REVIEWS,
    categories,
    distribution,
    ...recommendation(reviews),
    ...repeat,
    ...acceptance,
    ...cancellation,
    ...response,
  };
  return { ...base, badges: badgesFor(base, targetType) };
}

export function lowestCategory(summary: ReputationSummary): CategoryAverage | null {
  const rated = summary.categories.filter((item) => item.average !== null && item.count >= MIN_RATE_RESPONSES);
  if (rated.length === 0) return null;
  return rated.reduce((lowest, item) => ((item.average ?? 6) < (lowest.average ?? 6) ? item : lowest));
}

export function canEditReview(
  review: MarketplaceReview,
  engagement: MarketplaceEngagement | undefined,
  reviews: MarketplaceReview[],
  now = new Date(),
): boolean {
  if (!engagement?.completedAt || review.moderation === "removed") return false;
  if (now.getTime() >= reviewWindowEndsAt(engagement.completedAt).getTime()) return false;
  return !counterpartReview(review, reviews);
}
