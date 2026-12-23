import { publishedReviewsFor, summarizeReputation } from "@/lib/reputation/engine";
import { reputationFromStore } from "@/lib/reputation/dataset";
import type { ReviewTarget } from "@/lib/reputation/types";
import type { DemoStore } from "@/types";
import { ReviewBrowser } from "@/components/reputation/review-browser";

export function ReputationPanel({
  store,
  targetType,
  targetId,
  title,
  verificationLabel,
  photoFallback,
  memberSince,
}: {
  store: DemoStore;
  targetType: ReviewTarget;
  targetId: string;
  title: string;
  verificationLabel: string;
  photoFallback?: string;
  memberSince?: string;
}) {
  const dataset = reputationFromStore(store);
  const summary = summarizeReputation(dataset, targetType, targetId);
  const reviews = publishedReviewsFor(dataset, targetType, targetId);
  const practitioners = new Map(store.practitioners.map((item) => [item.userId, item]));
  const clinics = new Map(store.clinics.map((item) => [item.ownerUserId, item]));

  const cards = reviews.map((review) => {
    const engagement = dataset.engagements.find((item) => item.id === review.engagementId);
    const reviewer =
      review.reviewerRole === "practitioner"
        ? practitioners.get(review.reviewerUserId)
        : undefined;
    const clinic = review.reviewerRole === "clinic" ? clinics.get(review.reviewerUserId) : undefined;
    const response = dataset.reviewResponses.find((item) => item.reviewId === review.id);
    return {
      id: review.id,
      name: reviewer?.displayName || clinic?.name || "Demonstration reviewer",
      specialty: reviewer?.primarySpecialty || clinic?.specialties[0] || "Marketplace participant",
      overall: review.overall,
      date: review.submittedAt,
      engagement: engagement?.label || "Completed engagement",
      comment: review.comment,
      improvement: review.improvement,
      tags: review.tags,
      response: response?.body,
      responseEdited: response?.edited,
      responseDate: response?.updatedAt,
    };
  });

  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-[#102A36]">{title}</h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Demonstration marketplace feedback. Star ratings do not establish clinical qualifications or procedure eligibility.
          </p>
        </div>
        <p className="text-sm text-[#102A36]">{verificationLabel}</p>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Overall rating" value={summary.overall === null ? "No published rating yet" : `${summary.overall.toFixed(1)} / 5`} />
        <Metric label="Published reviews" value={String(summary.reviewCount)} />
        <Metric
          label="Would work together again"
          value={
            summary.recommendationPercent === null
              ? "Not enough data yet"
              : `${summary.recommendationPercent}% · ${summary.recommendationResponses} responses`
          }
        />
        <Metric
          label={targetType === "clinic" ? "Completed bookings" : "Completed assignments"}
          value={String(summary.completedEngagements)}
        />
      </div>

      {summary.limitedHistory ? (
        <p className="mt-3 text-sm text-[#64748B]">Limited review history. Counts stay visible while rates wait for more responses.</p>
      ) : null}

      {summary.badges.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-2">
          {summary.badges.map((badge) => (
            <li key={badge.id} className="rounded-full bg-[#DDF3EE] px-3 py-1 text-xs text-[#087F78]" title={badge.criteria}>
              {badge.label}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-3">
          {summary.categories.map((category) => (
            <div key={category.key}>
              <div className="flex justify-between gap-3 text-sm">
                <span>{category.label}</span>
                <span>{category.average === null ? "Not enough data yet" : `${category.average.toFixed(1)} · ${category.count}`}</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-[#F3F6F5]">
                <div className="h-2 rounded-full bg-[#087F78]" style={{ width: `${((category.average || 0) / 5) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div>
          <h3 className="font-semibold text-[#102A36]">Rating Distribution</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {([5, 4, 3, 2, 1] as const).map((star) => (
              <li key={star} className="flex items-center gap-3">
                <span className="w-14">{star} stars</span>
                <span className="h-2 flex-1 rounded-full bg-[#F3F6F5]">
                  <span
                    className="block h-2 rounded-full bg-[#102A36]"
                    style={{ width: `${summary.reviewCount ? (summary.distribution[star] / summary.reviewCount) * 100 : 0}%` }}
                  />
                </span>
                <span className="w-8 text-right">{summary.distribution[star]}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Metric
          label={targetType === "clinic" ? "Returning practitioner rate" : "Repeat clinic engagement rate"}
          value={summary.repeatRate === null ? "Not enough data yet" : `${summary.repeatRate}%`}
          hint="Share of unique counterparts with at least two completed engagements."
        />
        <Metric
          label="Cancellation rate"
          value={summary.cancellationRate === null ? "Not enough data yet" : `${summary.cancellationRate}%`}
          hint="Counts only cancellations initiated by this profile."
        />
        <Metric
          label="Average response time"
          value={summary.responseHours === null ? "Not enough data yet" : `${summary.responseHours} hours`}
          hint={`Last demonstration period. ${summary.responseSamples} human responses. Automated replies are excluded.`}
        />
        {targetType === "clinic" ? (
          <Metric
            label="Booking acceptance rate"
            value={summary.acceptanceRate === null ? "Not enough data yet" : `${summary.acceptanceRate}%`}
            hint="Accepted divided by accepted and declined requests. Pending, expired and withdrawn requests are excluded."
          />
        ) : null}
        <Metric label="Unique counterparts" value={String(summary.uniqueCounterparts)} />
        {targetType === "practitioner" ? (
          <Metric label="Completed visiting assignments" value={String(summary.completedVisitingAssignments)} />
        ) : null}
        <Metric
          label="Membership duration"
          value={memberSince ? membershipLabel(memberSince) : "Not enough data yet"}
          hint="Time since this demonstration profile was created."
        />
      </div>

      <ReviewBrowser reviews={cards} emptyLabel={photoFallback || "No published demonstration reviews yet."} />
    </section>
  );
}

function membershipLabel(createdAt: string) {
  const months = Math.max(0, Math.round((Date.parse("2026-12-22T00:00:00.000Z") - new Date(createdAt).getTime()) / (30 * 86400000)));
  if (!Number.isFinite(months)) return "Not enough data yet";
  if (months < 1) return "Less than one month";
  return `${months} month${months === 1 ? "" : "s"}`;
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-[#E5EAE9] bg-white p-4" title={hint}>
      <p className="text-sm text-[#64748B]">{label}</p>
      <p className="mt-1 font-semibold text-[#102A36]">{value}</p>
      {hint ? <p className="mt-1 text-xs text-[#64748B]">{hint}</p> : null}
    </div>
  );
}
