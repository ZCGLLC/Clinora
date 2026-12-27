"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth/session";
import { anyOffPlatformPaymentRequest, PAYMENT_REQUEST_BLOCKED } from "@/lib/messages/safety";
import { DEMO_LIMITS } from "@/lib/demo/limits";
import { getDemoStore, updateDemoStore } from "@/lib/demo/store";
import {
  CLINIC_CATEGORIES,
  PRACTITIONER_CATEGORIES,
  RESPONSE_TEXT_LIMIT,
} from "@/lib/reputation/config";
import { eligibilityError, validateDraft, type ReviewDraft } from "@/lib/reputation/eligibility";
import { canEditReview } from "@/lib/reputation/engine";
import type { ReviewTarget } from "@/lib/reputation/types";

function roleForSession(roles: string[]): ReviewTarget | null {
  if (roles.includes("clinic_owner") && !roles.includes("practitioner")) return "clinic";
  if (roles.includes("practitioner")) return "practitioner";
  if (roles.includes("clinic_owner")) return "clinic";
  return null;
}

export async function submitMarketplaceReview(draft: ReviewDraft & { reviewerRole: ReviewTarget }) {
  const session = await getSession();
  if (!session) return { ok: false, error: "Open a demonstration dashboard before reviewing." };
  const store = await getDemoStore();
  const engagement = store.engagements?.find((item) => item.id === draft.engagementId);
  const reviewerRole = draft.reviewerRole;
  const keys = (reviewerRole === "clinic" ? PRACTITIONER_CATEGORIES : CLINIC_CATEGORIES).map((item) => item.key);
  const invalid = validateDraft(draft, keys);
  if (invalid) return { ok: false, error: invalid };
  if (anyOffPlatformPaymentRequest(draft.comment, draft.improvement, draft.tags)) return { ok: false, error: PAYMENT_REQUEST_BLOCKED };
  const blocked = eligibilityError({
    engagement,
    reviewerUserId: session.userId,
    reviewerRole,
    reviews: store.marketplaceReviews ?? [],
  });
  if (blocked) return { ok: false, error: blocked };
  if (!engagement) return { ok: false, error: "This engagement could not be found." };
  if ((store.marketplaceReviews?.length || 0) >= DEMO_LIMITS.reviewsTotal) {
    return { ok: false, error: "This demonstration has reached its review limit." };
  }

  const now = new Date().toISOString();
  await updateDemoStore((current) => {
    current.marketplaceReviews = current.marketplaceReviews ?? [];
    current.marketplaceReviews.push({
      id: `mrev-${crypto.randomUUID()}`,
      engagementId: engagement.id,
      reviewerUserId: session.userId,
      reviewerRole,
      targetType: reviewerRole === "clinic" ? "practitioner" : "clinic",
      targetId: reviewerRole === "clinic" ? engagement.practitionerId : engagement.clinicId,
      categories: draft.categories,
      overall: draft.overall,
      wouldWorkAgain: draft.wouldWorkAgain,
      comment: draft.comment.trim(),
      improvement: draft.improvement.trim(),
      tags: draft.tags,
      submittedAt: now,
      updatedAt: now,
      edited: false,
      moderation: "visible",
      isDemo: true,
    });
  });
  revalidatePath("/dashboard");
  revalidatePath("/clinics");
  revalidatePath("/professionals");
  const updated = await getDemoStore();
  const submitted = (updated.marketplaceReviews ?? []).filter((item) => item.engagementId === engagement.id);
  const published = submitted.some((item) => item.reviewerRole === "clinic") && submitted.some((item) => item.reviewerRole === "practitioner");
  return { ok: true, published };
}

export async function editMarketplaceReview(reviewId: string, draft: ReviewDraft) {
  const session = await getSession();
  if (!session) return { ok: false, error: "Sign in to edit a demonstration review." };
  const store = await getDemoStore();
  const review = store.marketplaceReviews?.find((item) => item.id === reviewId);
  if (!review || review.reviewerUserId !== session.userId) {
    return { ok: false, error: "You can edit only your own review." };
  }
  const engagement = store.engagements?.find((item) => item.id === review.engagementId);
  if (!canEditReview(review, engagement, store.marketplaceReviews ?? [])) {
    return { ok: false, error: "This review can no longer be edited." };
  }
  const keys = (review.reviewerRole === "clinic" ? PRACTITIONER_CATEGORIES : CLINIC_CATEGORIES).map((item) => item.key);
  const invalid = validateDraft({ ...draft, engagementId: review.engagementId }, keys);
  if (invalid) return { ok: false, error: invalid };
  if (anyOffPlatformPaymentRequest(draft.comment, draft.improvement, draft.tags)) return { ok: false, error: PAYMENT_REQUEST_BLOCKED };
  await updateDemoStore((current) => {
    const target = current.marketplaceReviews?.find((item) => item.id === reviewId);
    if (!target) return;
    target.categories = draft.categories;
    target.overall = draft.overall;
    target.wouldWorkAgain = draft.wouldWorkAgain;
    target.comment = draft.comment.trim();
    target.improvement = draft.improvement.trim();
    target.tags = draft.tags;
    target.updatedAt = new Date().toISOString();
    target.edited = true;
  });
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function respondToReview(reviewId: string, body: string) {
  const session = await getSession();
  if (!session) return { ok: false, error: "Sign in to respond." };
  const text = body.trim();
  if (!text) return { ok: false, error: "Write a professional response." };
  if (anyOffPlatformPaymentRequest(text)) return { ok: false, error: PAYMENT_REQUEST_BLOCKED };
  if (text.length > RESPONSE_TEXT_LIMIT) return { ok: false, error: "Responses must be 500 characters or fewer." };
  const store = await getDemoStore();
  const review = store.marketplaceReviews?.find((item) => item.id === reviewId);
  if (!review) return { ok: false, error: "Review not found." };
  const engagement = store.engagements?.find((item) => item.id === review.engagementId);
  const ownsTarget =
    (review.targetType === "clinic" && engagement?.clinicOwnerUserId === session.userId) ||
    (review.targetType === "practitioner" && engagement?.practitionerUserId === session.userId);
  if (!ownsTarget) return { ok: false, error: "Only the reviewed party can publish a response." };
  const now = new Date().toISOString();
  await updateDemoStore((current) => {
    current.reviewResponses = current.reviewResponses ?? [];
    const existing = current.reviewResponses.find((item) => item.reviewId === reviewId);
    if (existing) {
      existing.body = text;
      existing.updatedAt = now;
      existing.edited = true;
    } else {
      current.reviewResponses.push({
        id: `resp-${crypto.randomUUID()}`,
        reviewId,
        authorUserId: session.userId,
        body: text,
        createdAt: now,
        updatedAt: now,
        edited: false,
      });
    }
  });
  revalidatePath("/clinics");
  revalidatePath("/professionals");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function reportReview(input: {
  reviewId: string;
  responseId?: string;
  reason: string;
  details: string;
  seriousSafety: boolean;
}) {
  const session = await getSession();
  if (!session) return { ok: false, error: "Sign in to report a review." };
  if (!input.reason) return { ok: false, error: "Choose a reporting reason." };
  const store = await getDemoStore();
  const existingReports = (store.reviewReports ?? []).filter((report) => report.reporterUserId === session.userId).length;
  if (existingReports >= DEMO_LIMITS.reportsPerUser) {
    return { ok: false, error: "This demonstration account has reached its report limit." };
  }
  const now = new Date().toISOString();
  await updateDemoStore((current) => {
    current.reviewReports = current.reviewReports ?? [];
    current.reviewReports.push({
      id: `report-${crypto.randomUUID()}`,
      reviewId: input.reviewId,
      responseId: input.responseId,
      reporterUserId: session.userId,
      reason: input.reason,
      details: input.details.trim().slice(0, 1000),
      seriousSafety: input.seriousSafety,
      status: "submitted",
      createdAt: now,
      updatedAt: now,
    });
  });
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function advanceDemoReport(
  reportId: string,
  status: "under_review" | "resolved" | "dismissed" | "removed" = "under_review",
) {
  const session = await getSession();
  if (!session?.roles.includes("admin")) {
    return { ok: false, error: "Only demonstration administrators can update moderation status." };
  }
  await updateDemoStore((current) => {
    const report = current.reviewReports?.find((item) => item.id === reportId);
    if (!report) return;
    report.status = status;
    report.updatedAt = new Date().toISOString();
    if (status === "removed" || (status === "resolved" && report.reason === "Spam")) {
      const review = current.marketplaceReviews?.find((item) => item.id === report.reviewId);
      if (review) review.moderation = "removed";
      report.status = "removed";
    }
  });
  revalidatePath("/dashboard/admin");
  revalidatePath("/clinics");
  revalidatePath("/professionals");
  return { ok: true };
}

export async function currentReviewerRole() {
  const session = await getSession();
  if (!session) return null;
  return roleForSession(session.roles);
}
