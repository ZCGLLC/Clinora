"use client";

import { useState } from "react";
import { reportReview, respondToReview } from "@/lib/actions/reviews";
import { CONFIDENTIALITY_WARNING, REPORT_REASONS, RESPONSE_TEXT_LIMIT } from "@/lib/reputation/config";
import { ReviewForm } from "@/components/reputation/review-form";
import { Button } from "@/components/ui/button";
import type { ReviewTarget, WouldWorkAgain } from "@/lib/reputation/types";

type ManagedReview = {
  id: string;
  overall: number;
  comment: string;
  engagement: string;
  response?: string;
  pending?: boolean;
  editable?: boolean;
  engagementId?: string;
  reviewerRole?: ReviewTarget;
  subjectName?: string;
  subjectMeta?: string;
  photoUrl?: string;
  categories?: Record<string, number | "na">;
  wouldWorkAgain?: WouldWorkAgain;
  improvement?: string;
  tags?: string[];
};

export function ReviewManageList({
  mode,
  reviews,
}: {
  mode: "received" | "given";
  reviews: ManagedReview[];
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [reporting, setReporting] = useState<string | null>(null);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [notice, setNotice] = useState("");
  if (reviews.length === 0) return <p className="text-sm text-[#64748B]">No reviews in this view.</p>;
  return (
    <div className="space-y-3">
      {reviews.map((review) => (
        <article key={review.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
          <p className="font-medium text-[#102A36]">{review.overall}/5 · {review.engagement}</p>
          <p className="mt-1 text-sm text-[#64748B]">{review.comment || "No written comment"}</p>
          {review.pending ? <p className="mt-2 text-xs text-[#087F78]">Pending publication</p> : <p className="mt-2 text-xs text-[#64748B]">Published demonstration review</p>}
          {mode === "received" ? (
            <div className="mt-3">
              {review.response ? <p className="text-sm">Response: {review.response}</p> : null}
              <p className="mt-2 text-xs text-[#64748B]">{CONFIDENTIALITY_WARNING}</p>
              <textarea
                className="mt-2 min-h-20 w-full rounded-xl border border-[#E5EAE9] p-3 text-sm"
                maxLength={RESPONSE_TEXT_LIMIT}
                value={drafts[review.id] ?? review.response ?? ""}
                onChange={(event) => setDrafts((current) => ({ ...current, [review.id]: event.target.value }))}
              />
              <p className="text-xs text-[#64748B]">{(drafts[review.id] ?? review.response ?? "").length}/{RESPONSE_TEXT_LIMIT}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={async () => {
                  const result = await respondToReview(review.id, drafts[review.id] ?? "");
                  setNotice(result.ok ? "Response saved." : result.error || "Unable to respond.");
                }}>Publish response</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setReporting(review.id)}>Report review</Button>
              </div>
            </div>
          ) : null}
          {mode === "given" && review.editable && review.engagementId && review.reviewerRole ? (
            <div className="mt-3">
              <Button type="button" size="sm" variant="outline" onClick={() => setEditing(editing === review.id ? null : review.id)}>
                {editing === review.id ? "Close editor" : "Edit review"}
              </Button>
              {editing === review.id ? (
                <div className="mt-3">
                  <ReviewForm
                    engagementId={review.engagementId}
                    reviewerRole={review.reviewerRole}
                    subjectName={review.subjectName || "Marketplace participant"}
                    subjectMeta={review.subjectMeta || review.engagement}
                    photoUrl={review.photoUrl}
                    reviewId={review.id}
                    initial={{
                      categories: review.categories || {},
                      overall: review.overall,
                      wouldWorkAgain: review.wouldWorkAgain || "unsure",
                      comment: review.comment,
                      improvement: review.improvement || "",
                      tags: review.tags || [],
                    }}
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </article>
      ))}
      {reporting ? (
        <div className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
          <p className="font-medium text-[#102A36]">Report review</p>
          <p className="mt-1 text-sm text-[#64748B]">A report does not remove a review.</p>
          <select className="mt-3 h-11 w-full rounded-xl border border-[#E5EAE9] px-3" value={reason} onChange={(event) => setReason(event.target.value)}>
            {REPORT_REASONS.map((item) => <option key={item}>{item}</option>)}
          </select>
          <textarea className="mt-3 min-h-20 w-full rounded-xl border border-[#E5EAE9] p-3 text-sm" value={details} onChange={(event) => setDetails(event.target.value)} />
          <div className="mt-3 flex gap-2">
            <Button type="button" size="sm" onClick={async () => {
              const result = await reportReview({ reviewId: reporting, reason, details, seriousSafety: false });
              setNotice(result.ok ? "Report submitted." : result.error || "Unable to report.");
              setReporting(null);
            }}>Submit report</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setReporting(null)}>Cancel</Button>
          </div>
        </div>
      ) : null}
      {notice ? <p className="text-sm">{notice}</p> : null}
    </div>
  );
}
