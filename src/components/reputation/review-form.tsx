"use client";

import { useMemo, useState } from "react";
import { editMarketplaceReview, submitMarketplaceReview } from "@/lib/actions/reviews";
import {
  CLINIC_CATEGORIES,
  CLINIC_TAGS,
  CONFIDENTIALITY_WARNING,
  DOUBLE_BLIND_NOTICE,
  PRACTITIONER_CATEGORIES,
  PRACTITIONER_TAGS,
  REVIEW_TEXT_LIMIT,
} from "@/lib/reputation/config";
import type { ReviewTarget, WouldWorkAgain } from "@/lib/reputation/types";
import { StarRating } from "@/components/reputation/star-rating";
import { Button } from "@/components/ui/button";

export function ReviewForm({
  engagementId,
  reviewerRole,
  subjectName,
  subjectMeta,
  photoUrl,
  reviewId,
  initial,
}: {
  engagementId: string;
  reviewerRole: ReviewTarget;
  subjectName: string;
  subjectMeta: string;
  photoUrl?: string;
  reviewId?: string;
  initial?: {
    categories: Record<string, number | "na">;
    overall: number;
    wouldWorkAgain: WouldWorkAgain;
    comment: string;
    improvement: string;
    tags: string[];
  };
}) {
  const categories = reviewerRole === "clinic" ? PRACTITIONER_CATEGORIES : CLINIC_CATEGORIES;
  const tags = reviewerRole === "clinic" ? PRACTITIONER_TAGS : CLINIC_TAGS;
  const [scores, setScores] = useState<Record<string, number | "na">>(initial?.categories ?? {});
  const [overall, setOverall] = useState<number | null>(initial?.overall ?? null);
  const [again, setAgain] = useState<WouldWorkAgain | "">(initial?.wouldWorkAgain ?? "");
  const [comment, setComment] = useState(initial?.comment ?? "");
  const [improvement, setImprovement] = useState(initial?.improvement ?? "");
  const [selectedTags, setSelectedTags] = useState<string[]>(initial?.tags ?? []);
  const [preview, setPreview] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  const title =
    reviewerRole === "clinic"
      ? "How Was Your Experience Working With This Practitioner?"
      : "How Was Your Experience At This Clinic?";

  const ready = useMemo(
    () => overall !== null && again !== "" && categories.every((item) => scores[item.key] !== undefined),
    [again, categories, overall, scores],
  );

  async function submit() {
    if (!overall || !again) return;
    setPending(true);
    const draft = {
      engagementId,
      categories: scores,
      overall,
      wouldWorkAgain: again,
      comment,
      improvement,
      tags: selectedTags,
    };
    const result = reviewId
      ? await editMarketplaceReview(reviewId, draft)
      : await submitMarketplaceReview({ ...draft, reviewerRole });
    setPending(false);
    const nextMessage = result.ok
      ? "published" in result && result.published
        ? "Review submitted. Both parties have now submitted, so the demonstration reviews are published."
        : reviewId
          ? "Review updated. It stays hidden until both parties submit or the review period ends."
          : "Review submitted. It stays hidden until both parties submit or the review period ends."
      : result.error || "Unable to submit.";
    setMessage(nextMessage);
    if (result.ok) {
      sessionStorage.setItem("clinova-review-notice", nextMessage);
      window.location.reload();
    }
  }

  return (
    <div className="space-y-4 rounded-3xl border border-[#E5EAE9] bg-white p-5">
      <div className="flex gap-4">
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl} alt="" className="h-16 w-16 rounded-2xl object-cover" />
        ) : null}
        <div>
          <h2 className="text-xl font-semibold text-[#102A36]">{title}</h2>
          <p className="mt-1 font-medium text-[#102A36]">{subjectName}</p>
          <p className="text-sm text-[#64748B]">{subjectMeta}</p>
          <p className="mt-1 text-xs text-[#087F78]">Fictional demonstration review</p>
        </div>
      </div>
      <p className="rounded-2xl bg-[#F3F6F5] p-3 text-sm text-[#102A36]">{DOUBLE_BLIND_NOTICE}</p>
      <p className="rounded-2xl border border-[#F3D2A2] bg-[#FFF8EE] p-3 text-sm text-[#102A36]">{CONFIDENTIALITY_WARNING}</p>
      {categories.map((category) => (
        <StarRating
          key={category.key}
          label={category.label}
          value={scores[category.key] ?? null}
          allowNa
          onChange={(value) => setScores((current) => ({ ...current, [category.key]: value }))}
        />
      ))}
      <StarRating label="Overall experience" value={overall} onChange={(value) => setOverall(value === "na" ? null : value)} />
      <fieldset>
        <legend className="text-sm font-medium text-[#102A36]">
          {reviewerRole === "clinic" ? "Would you work with this practitioner again?" : "Would you work at this clinic again?"}
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(["yes", "no", "unsure"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setAgain(option)}
              className={`h-11 rounded-lg border px-4 text-sm capitalize ${again === option ? "border-[#087F78] bg-[#DDF3EE]" : "border-[#E5EAE9]"}`}
            >
              {option}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm text-[#102A36]">
        {reviewerRole === "clinic" ? "Describe your professional experience with this practitioner." : "What stood out about your experience?"}
        <textarea
          className="mt-1 min-h-24 w-full rounded-xl border border-[#E5EAE9] p-3"
          maxLength={REVIEW_TEXT_LIMIT}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
        />
        <span className="text-xs text-[#64748B]">{comment.length}/{REVIEW_TEXT_LIMIT}</span>
      </label>
      <label className="block text-sm text-[#102A36]">
        {reviewerRole === "clinic" ? "How could this practitioner improve future collaborations?" : "What could this clinic improve?"}
        <textarea
          className="mt-1 min-h-20 w-full rounded-xl border border-[#E5EAE9] p-3"
          maxLength={REVIEW_TEXT_LIMIT}
          value={improvement}
          onChange={(event) => setImprovement(event.target.value)}
        />
        <span className="text-xs text-[#64748B]">{improvement.length}/{REVIEW_TEXT_LIMIT}</span>
      </label>
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => {
          const active = selectedTags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTags((current) => (active ? current.filter((item) => item !== tag) : [...current, tag]))}
              className={`rounded-full border px-3 py-2 text-xs ${active ? "border-[#087F78] bg-[#DDF3EE]" : "border-[#E5EAE9]"}`}
            >
              {tag}
            </button>
          );
        })}
      </div>
      {preview ? (
        <div className="rounded-2xl bg-[#FAFBFA] p-4 text-sm">
          <p className="font-medium">Preview</p>
          <p className="mt-2">Overall {overall}/5 · Would work again: {again}</p>
          <p className="mt-1 text-[#64748B]">{comment || "No written comment"}</p>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => setPreview(true)} disabled={!ready}>
          Preview review
        </Button>
        <Button type="button" onClick={submit} disabled={!ready || !preview || pending}>
          {reviewId ? "Save review changes" : "Submit review"}
        </Button>
      </div>
      {message ? <p className="text-sm text-[#102A36]">{message}</p> : null}
    </div>
  );
}
