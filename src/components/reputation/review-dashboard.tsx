import Link from "next/link";
import { ReviewForm } from "@/components/reputation/review-form";
import { ReviewNotice } from "@/components/reputation/review-notice";
import { ReputationPanel } from "@/components/reputation/reputation-panel";
import { ReviewManageList } from "@/components/reputation/review-manage-list";
import { canEditReview, lowestCategory, publishedReviewsFor, summarizeReputation } from "@/lib/reputation/engine";
import { reputationFromStore } from "@/lib/reputation/dataset";
import type { ReviewTarget } from "@/lib/reputation/types";
import type { DemoStore } from "@/types";

export function ReviewDashboard({
  store,
  userId,
  role,
  targetId,
  tab,
  nowMs,
}: {
  store: DemoStore;
  userId: string;
  role: ReviewTarget;
  targetId: string;
  tab: string;
  nowMs: number;
}) {
  const dataset = reputationFromStore(store);
  const base = role === "clinic" ? "/dashboard/clinic/reviews" : "/dashboard/practitioner/reviews";
  const tabs = [
    ["received", "Reviews Received"],
    ["given", "Reviews Given"],
    ["pending", "Pending Reviews"],
    ["overview", "Reputation Overview"],
  ] as const;
  const summary = summarizeReputation(dataset, role, targetId);
  const lowest = lowestCategory(summary);
  const pending = dataset.engagements.filter((engagement) => {
    if (engagement.status !== "completed" || !engagement.completedAt) return false;
    const mine = role === "clinic" ? engagement.clinicOwnerUserId === userId : engagement.practitionerUserId === userId;
    if (!mine) return false;
    const already = dataset.marketplaceReviews.some((review) => review.engagementId === engagement.id && review.reviewerUserId === userId);
    const ends = new Date(engagement.completedAt).getTime() + 14 * 24 * 60 * 60 * 1000;
    return !already && nowMs <= ends;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Reviews & Reputation</h1>
        <p className="mt-1 text-sm text-[#64748B]">Fictional demonstration records. Reviews stay hidden until both parties submit or the review period ends.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {tabs.map(([id, label]) => (
          <Link key={id} href={`${base}?tab=${id}`} className={`rounded-full px-3 py-2 text-sm ${tab === id ? "bg-[#102A36] text-white" : "border border-[#E5EAE9] bg-white"}`}>
            {label}
          </Link>
        ))}
      </div>
      <ReviewNotice />
      {tab === "pending" ? (
        <div className="space-y-4">
          {pending.length === 0 ? <p className="text-sm text-[#64748B]">No pending reviews.</p> : null}
          {pending.map((engagement) => {
            const clinic = store.clinics.find((item) => item.id === engagement.clinicId);
            const practitioner = store.practitioners.find((item) => item.id === engagement.practitionerId);
            const ends = new Date(new Date(engagement.completedAt!).getTime() + 14 * 86400000);
            const days = Math.max(0, Math.ceil((ends.getTime() - nowMs) / 86400000));
            return (
              <div key={engagement.id} className="space-y-3">
                <p className="text-sm text-[#64748B]">{engagement.label} · completed {new Date(engagement.completedAt!).toLocaleDateString("en-PK")} · {days} days remaining</p>
                <ReviewForm
                  engagementId={engagement.id}
                  reviewerRole={role}
                  subjectName={role === "clinic" ? practitioner?.displayName || "Practitioner" : clinic?.name || "Clinic"}
                  subjectMeta={`${role === "clinic" ? practitioner?.primarySpecialty || "" : clinic?.area || ""} · Completed`}
                  photoUrl={role === "clinic" ? practitioner?.photoUrl : clinic?.photos[0]?.url}
                />
              </div>
            );
          })}
        </div>
      ) : null}
      {tab === "received" ? (
        <ReviewManageList
          mode="received"
          reviews={publishedReviewsFor(dataset, role, targetId).map((review) => ({
            id: review.id,
            overall: review.overall,
            comment: review.comment,
            engagement: dataset.engagements.find((item) => item.id === review.engagementId)?.label || "Engagement",
            response: dataset.reviewResponses.find((item) => item.reviewId === review.id)?.body,
          }))}
        />
      ) : null}
      {tab === "given" ? (
        <ReviewManageList
          mode="given"
          reviews={dataset.marketplaceReviews.filter((review) => review.reviewerUserId === userId).map((review) => {
            const engagement = dataset.engagements.find((item) => item.id === review.engagementId);
            const clinic = store.clinics.find((item) => item.id === engagement?.clinicId);
            const practitioner = store.practitioners.find((item) => item.id === engagement?.practitionerId);
            return {
              id: review.id,
              overall: review.overall,
              comment: review.comment,
              engagement: engagement?.label || "Engagement",
              pending: !publishedReviewsFor(dataset, review.targetType, review.targetId).some((item) => item.id === review.id),
              editable: canEditReview(review, engagement, dataset.marketplaceReviews, new Date(nowMs)),
              engagementId: review.engagementId,
              reviewerRole: review.reviewerRole,
              subjectName: review.reviewerRole === "clinic" ? practitioner?.displayName || "Practitioner" : clinic?.name || "Clinic",
              subjectMeta: `${engagement?.label || "Engagement"} · Completed`,
              photoUrl: review.reviewerRole === "clinic" ? practitioner?.photoUrl : clinic?.photos[0]?.url,
              categories: review.categories,
              wouldWorkAgain: review.wouldWorkAgain,
              improvement: review.improvement,
              tags: review.tags,
            };
          })}
        />
      ) : null}
      {tab === "overview" ? (
        <div>
          <ReputationPanel store={store} targetType={role} targetId={targetId} title="Reputation Overview" verificationLabel="Demonstration profile" />
          {lowest ? (
            <p className="mt-4 rounded-2xl bg-white p-4 text-sm text-[#102A36]">
              {lowest.label} is currently your lowest-rated category at {lowest.average?.toFixed(1)} out of 5.
            </p>
          ) : (
            <p className="mt-4 text-sm text-[#64748B]">Not enough review data yet for an improvement suggestion.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
