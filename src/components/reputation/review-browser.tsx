"use client";

import { useMemo, useState } from "react";
import { reportReview } from "@/lib/actions/reviews";
import { REPORT_REASONS } from "@/lib/reputation/config";
import { Button } from "@/components/ui/button";

type ReviewCard = {
  id: string;
  name: string;
  specialty: string;
  overall: number;
  date: string;
  engagement: string;
  comment: string;
  improvement: string;
  tags: string[];
  response?: string;
  responseEdited?: boolean;
  responseDate?: string;
};

export function ReviewBrowser({ reviews, emptyLabel }: { reviews: ReviewCard[]; emptyLabel: string }) {
  const [query, setQuery] = useState("");
  const [rating, setRating] = useState("all");
  const [engagement, setEngagement] = useState("all");
  const [sort, setSort] = useState("newest");
  const [visible, setVisible] = useState(4);
  const [reporting, setReporting] = useState<string | null>(null);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [serious, setSerious] = useState(false);
  const [notice, setNotice] = useState("");

  const filtered = useMemo(() => {
    const next = reviews.filter((review) => {
      const haystack = `${review.name} ${review.comment} ${review.engagement}`.toLowerCase();
      if (query && !haystack.includes(query.toLowerCase())) return false;
      if (rating !== "all" && String(review.overall) !== rating) return false;
      if (engagement !== "all" && review.engagement !== engagement) return false;
      return true;
    });
    next.sort((a, b) => {
      if (sort === "highest") return b.overall - a.overall;
      if (sort === "lowest") return a.overall - b.overall;
      return b.date.localeCompare(a.date);
    });
    return next;
  }, [engagement, query, rating, reviews, sort]);

  return (
    <div className="mt-8">
      <div className="grid gap-3 md:grid-cols-4">
        <input className="h-11 rounded-xl border border-[#E5EAE9] px-3 text-sm" placeholder="Search reviews" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search reviews" />
        <select className="h-11 rounded-xl border border-[#E5EAE9] px-3 text-sm" value={rating} onChange={(event) => setRating(event.target.value)} aria-label="Filter by rating">
          <option value="all">All ratings</option>
          {[5, 4, 3, 2, 1].map((star) => <option key={star} value={star}>{star} stars</option>)}
        </select>
        <select className="h-11 rounded-xl border border-[#E5EAE9] px-3 text-sm" value={engagement} onChange={(event) => setEngagement(event.target.value)} aria-label="Filter by engagement type">
          <option value="all">All engagement types</option>
          {[...new Set(reviews.map((review) => review.engagement))].map((item) => <option key={item}>{item}</option>)}
        </select>
        <select className="h-11 rounded-xl border border-[#E5EAE9] px-3 text-sm" value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort reviews">
          <option value="newest">Newest</option>
          <option value="highest">Highest rated</option>
          <option value="lowest">Lowest rated</option>
        </select>
      </div>
      <div className="mt-4 space-y-3">
        {filtered.slice(0, visible).map((review) => (
          <article key={review.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <p className="font-medium text-[#102A36]">{review.name}</p>
                <p className="text-xs text-[#64748B]">{review.specialty} · {review.engagement}</p>
              </div>
              <p className="text-sm font-semibold text-[#102A36]">{review.overall}/5</p>
            </div>
            <p className="mt-1 text-xs text-[#64748B]">{new Date(review.date).toLocaleDateString("en-PK")} · Demonstration review</p>
            {review.comment ? <p className="mt-2 text-sm text-[#475569]">{review.comment}</p> : null}
            {review.improvement ? <p className="mt-1 text-sm text-[#64748B]">Improvement note: {review.improvement}</p> : null}
            <div className="mt-2 flex flex-wrap gap-2">
              {review.tags.map((tag) => <span key={tag} className="rounded-full bg-[#F3F6F5] px-2 py-1 text-xs">{tag}</span>)}
            </div>
            {review.response ? (
              <div className="mt-3 rounded-xl bg-[#FAFBFA] p-3 text-sm">
                <p className="font-medium">Response {review.responseEdited ? "(edited)" : ""}</p>
                <p className="mt-1 text-[#475569]">{review.response}</p>
                {review.responseDate ? <p className="mt-1 text-xs text-[#64748B]">{new Date(review.responseDate).toLocaleDateString("en-PK")}</p> : null}
                <button type="button" className="mt-2 text-sm text-[#087F78]" onClick={() => setReporting(`response:${review.id}`)}>Report response</button>
              </div>
            ) : null}
            <button type="button" className="mt-3 text-sm text-[#087F78]" onClick={() => setReporting(review.id)}>Report review</button>
          </article>
        ))}
      </div>
      {filtered.length === 0 ? <p className="mt-4 text-sm text-[#64748B]">{emptyLabel}</p> : null}
      {visible < filtered.length ? (
        <Button type="button" variant="outline" className="mt-4" onClick={() => setVisible(filtered.length)}>Show all reviews</Button>
      ) : null}
      {reporting ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#102A36]/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Report review">
          <div className="w-full max-w-lg rounded-3xl bg-white p-5">
            <h3 className="text-lg font-semibold text-[#102A36]">Report review</h3>
            <p className="mt-2 text-sm text-[#64748B]">A report does not remove a review. Public star ratings are not a substitute for formal incident reporting.</p>
            <select className="mt-3 h-11 w-full rounded-xl border border-[#E5EAE9] px-3" value={reason} onChange={(event) => setReason(event.target.value)}>
              {REPORT_REASONS.map((item) => <option key={item}>{item}</option>)}
            </select>
            <textarea className="mt-3 min-h-24 w-full rounded-xl border border-[#E5EAE9] p-3 text-sm" value={details} onChange={(event) => setDetails(event.target.value)} placeholder="Additional information" />
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={serious} onChange={(event) => setSerious(event.target.checked)} />
              This is a serious safety concern and should use the private reporting pathway.
            </label>
            <div className="mt-4 flex gap-2">
              <Button type="button" onClick={async () => {
                const responseReport = reporting.startsWith("response:");
                const result = await reportReview({
                  reviewId: responseReport ? reporting.slice("response:".length) : reporting,
                  responseId: responseReport ? reporting : undefined,
                  reason,
                  details,
                  seriousSafety: serious,
                });
                setNotice(result.ok ? "Report submitted for demonstration moderation." : result.error || "Unable to report.");
                setReporting(null);
              }}>Submit report</Button>
              <Button type="button" variant="outline" onClick={() => setReporting(null)}>Cancel</Button>
            </div>
          </div>
        </div>
      ) : null}
      {notice ? <p className="mt-3 text-sm text-[#102A36]">{notice}</p> : null}
    </div>
  );
}
