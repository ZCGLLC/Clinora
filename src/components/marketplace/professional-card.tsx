import Image from "next/image";
import Link from "@/components/ui/link";
import { Badge } from "@/components/ui/badge";
import { formatPKR, initials } from "@/lib/utils";
import type { PractitionerProfile } from "@/types";

export function ProfessionalCard({
  practitioner,
  compareHref,
  compared,
  publishedRating,
  publishedReviewCount,
  completedEngagements,
  matchNotes,
}: {
  practitioner: PractitionerProfile;
  compareHref?: string;
  compared?: boolean;
  publishedRating?: number | null;
  publishedReviewCount?: number;
  completedEngagements?: number;
  matchNotes?: string[];
}) {
  return (
    <article className="rounded-2xl border border-[#E5EAE9] bg-white p-5 shadow-[0_1px_2px_rgba(16,42,54,0.04)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(16,42,54,0.08)]">
      <div className="flex items-start gap-4">
        <div className="relative h-16 w-16 overflow-hidden rounded-2xl bg-[#DDF3EE]">
          {practitioner.photoUrl ? (
            <Image
              src={practitioner.photoUrl}
              alt={practitioner.displayName}
              fill
              className="object-cover"
              sizes="64px"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-[#087F78]">
              {initials(practitioner.displayName)}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <Link
            href={`/professionals/${practitioner.id}`}
            className="font-semibold text-[#102A36] hover:text-[#087F78]"
          >
            {practitioner.displayName}
          </Link>
          <p className="mt-0.5 text-sm text-[#64748B]">
            {practitioner.designation || practitioner.education} · {practitioner.yearsExperience} yrs
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge>{practitioner.primarySpecialty}</Badge>
            {practitioner.verificationStatus === "verified" ? (
              <Badge variant="success">Verified</Badge>
            ) : null}
          </div>
        </div>
      </div>
      <p className="mt-4 line-clamp-2 text-sm text-[#64748B]">{practitioner.bio}</p>
      {matchNotes && matchNotes.length > 0 ? (
        <ul className="mt-2 space-y-1 text-xs text-[#087F78]">
          {matchNotes.map((note) => <li key={note}>{note}</li>)}
        </ul>
      ) : null}
      <p className="mt-2 text-sm text-[#102A36]">
        {publishedReviewCount
          ? `${publishedRating == null ? "No published rating yet" : `${publishedRating.toFixed(1)} / 5`} · ${publishedReviewCount} demonstration reviews`
          : "New profile · no published reviews yet"}
      </p>
      {completedEngagements != null ? (
        <p className="mt-1 text-sm text-[#64748B]">{completedEngagements} completed professional engagements</p>
      ) : null}
      <div className="mt-4 flex items-center justify-between border-t border-[#E5EAE9] pt-3 text-sm">
        <span className="text-[#64748B]">
          {practitioner.preferredLocations.slice(0, 2).join(", ")}
        </span>
        <span className="font-medium text-[#102A36]">
          {practitioner.hourlyRateExpectation
            ? `${formatPKR(practitioner.hourlyRateExpectation)}/hr`
            : "Rate on request"}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-3">
        <Link href={`/professionals/${practitioner.id}`} className="text-sm font-medium text-[#087F78] hover:underline">
          View profile
        </Link>
        {compareHref ? (
          <Link href={compareHref} className="text-sm text-[#087F78] hover:underline">
            {compared ? "Remove from comparison" : "Add to comparison"}
          </Link>
        ) : null}
      </div>
    </article>
  );
}
