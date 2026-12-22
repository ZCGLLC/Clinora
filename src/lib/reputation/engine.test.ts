import { describe, expect, it } from "vitest";
import { eligibilityError } from "@/lib/reputation/eligibility";
import {
  isReviewPublished,
  publishedReviewsFor,
  summarizeReputation,
} from "@/lib/reputation/engine";
import type { MarketplaceEngagement, MarketplaceReview, ReputationDataset } from "@/lib/reputation/types";

const now = new Date("2026-12-22T12:00:00.000Z");

function engagement(partial: Partial<MarketplaceEngagement> = {}): MarketplaceEngagement {
  return {
    id: "eng-1",
    kind: "chair_rental",
    clinicId: "clinic-1",
    practitionerId: "prac-1",
    clinicOwnerUserId: "owner-1",
    practitionerUserId: "user-1",
    status: "completed",
    label: "Dental chair rental",
    scheduledAt: "2026-12-20T10:00:00.000Z",
    completedAt: "2026-12-21T10:00:00.000Z",
    isDemo: true,
    ...partial,
  };
}

function review(partial: Partial<MarketplaceReview> = {}): MarketplaceReview {
  return {
    id: "rev-1",
    engagementId: "eng-1",
    reviewerUserId: "user-1",
    reviewerRole: "practitioner",
    targetType: "clinic",
    targetId: "clinic-1",
    categories: { cleanliness: 5, equipment: "na", staff: 4, listing: 5, communication: 5, supplies: 4, value: 4 },
    overall: 5,
    wouldWorkAgain: "yes",
    comment: "Clear handover.",
    improvement: "",
    tags: [],
    submittedAt: "2026-12-21T12:00:00.000Z",
    updatedAt: "2026-12-21T12:00:00.000Z",
    edited: false,
    moderation: "visible",
    isDemo: true,
    ...partial,
  };
}

function dataset(reviews: MarketplaceReview[], engagements = [engagement()]): ReputationDataset {
  return {
    engagements,
    marketplaceReviews: reviews,
    reviewResponses: [],
    reviewReports: [],
    responseSamples: [],
    bookingDecisions: [],
  };
}

describe("review publication", () => {
  it("hides a single review while the window is open", () => {
    const only = review();
    expect(isReviewPublished(only, engagement(), [only], now)).toBe(false);
  });

  it("publishes both reviews when both parties have submitted", () => {
    const first = review();
    const second = review({
      id: "rev-2",
      reviewerUserId: "owner-1",
      reviewerRole: "clinic",
      targetType: "practitioner",
      targetId: "prac-1",
      overall: 4,
    });
    expect(isReviewPublished(first, engagement(), [first, second], now)).toBe(true);
    expect(isReviewPublished(second, engagement(), [first, second], now)).toBe(true);
  });

  it("publishes a single review after the 14-day window", () => {
    const only = review();
    const later = new Date("2027-01-10T12:00:00.000Z");
    expect(isReviewPublished(only, engagement(), [only], later)).toBe(true);
  });

  it("excludes removed reviews from public results", () => {
    const removed = review({ moderation: "removed" });
    const other = review({
      id: "rev-2",
      reviewerUserId: "owner-1",
      reviewerRole: "clinic",
      targetType: "practitioner",
      targetId: "prac-1",
    });
    expect(publishedReviewsFor(dataset([removed, other]), "clinic", "clinic-1", now)).toHaveLength(0);
  });

  it("excludes not applicable categories from averages", () => {
    const first = review({ categories: { cleanliness: 5, equipment: "na", staff: 3, listing: 5, communication: 5, supplies: 5, value: 5 } });
    const second = review({
      id: "rev-2",
      reviewerUserId: "owner-1",
      reviewerRole: "clinic",
      targetType: "practitioner",
      targetId: "prac-1",
    });
    const summary = summarizeReputation(dataset([first, second]), "clinic", "clinic-1", now);
    expect(summary.categories.find((item) => item.key === "equipment")?.count).toBe(0);
    expect(summary.categories.find((item) => item.key === "equipment")?.average).toBeNull();
    expect(summary.categories.find((item) => item.key === "cleanliness")?.average).toBe(5);
    expect(summary.overall).toBe(5);
  });

  it("does not show a recommendation percentage before five responses", () => {
    const first = review();
    const second = review({
      id: "rev-2",
      reviewerUserId: "owner-1",
      reviewerRole: "clinic",
      targetType: "practitioner",
      targetId: "prac-1",
    });
    const summary = summarizeReputation(dataset([first, second]), "clinic", "clinic-1", now);
    expect(summary.recommendationPercent).toBeNull();
    expect(summary.limitedHistory).toBe(true);
    expect(summary.overall).toBe(5);
  });
});

describe("review eligibility", () => {
  it("rejects pending and cancelled engagements", () => {
    expect(
      eligibilityError({
        engagement: engagement({ status: "pending", completedAt: undefined }),
        reviewerUserId: "user-1",
        reviewerRole: "practitioner",
        reviews: [],
        now,
      }),
    ).toMatch(/completed/);
    expect(
      eligibilityError({
        engagement: engagement({ status: "cancelled", cancelledBy: "clinic" }),
        reviewerUserId: "user-1",
        reviewerRole: "practitioner",
        reviews: [],
        now,
      }),
    ).toMatch(/completed/);
  });

  it("rejects a duplicate review", () => {
    expect(
      eligibilityError({
        engagement: engagement(),
        reviewerUserId: "user-1",
        reviewerRole: "practitioner",
        reviews: [review()],
        now,
      }),
    ).toMatch(/already/);
  });

  it("rejects an expired window", () => {
    expect(
      eligibilityError({
        engagement: engagement({ completedAt: "2026-11-01T10:00:00.000Z" }),
        reviewerUserId: "user-1",
        reviewerRole: "practitioner",
        reviews: [],
        now,
      }),
    ).toMatch(/ended/);
  });
});
