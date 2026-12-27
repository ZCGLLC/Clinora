"use client";

import Image from "next/image";
import Link from "@/components/ui/link";
import { Heart, MapPin, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { clinicHoursForDate, dateKeyInKarachi, isClinicOpenOnDate } from "@/lib/demo/hours";
import { formatPKR } from "@/lib/utils";
import type { Clinic, ClinicResource } from "@/types";

function nextOpenSession(clinic: Clinic, requestedDate?: string): string {
  if (requestedDate && isClinicOpenOnDate(clinic, requestedDate)) {
    const hours = clinicHoursForDate(clinic, requestedDate);
    if (hours) return `${requestedDate} from ${hours.start}`;
  }
  for (let offset = 0; offset < 21; offset += 1) {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    const key = dateKeyInKarachi(date);
    if (!isClinicOpenOnDate(clinic, key)) continue;
    const hours = clinicHoursForDate(clinic, key);
    if (!hours) continue;
    return `${key} from ${hours.start}`;
  }
  return "Check availability";
}

export function ClinicCard({
  clinic,
  resource,
  resources,
  saved,
  onToggleSave,
  hrefSuffix = "",
  requestedDate,
  publishedRating,
  publishedReviewCount,
  recommendationPercent,
  compareHref,
  compared,
  matchNotes,
}: {
  clinic: Clinic;
  resource?: ClinicResource;
  resources?: ClinicResource[];
  saved?: boolean;
  onToggleSave?: () => void;
  hrefSuffix?: string;
  requestedDate?: string;
  publishedRating?: number | null;
  publishedReviewCount?: number;
  recommendationPercent?: number | null;
  compareHref?: string;
  compared?: boolean;
  matchNotes?: string[];
}) {
  const cover =
    clinic.photos.find((p) => p.id === clinic.coverPhotoId) || clinic.photos[0];
  const equipment = (resources || (resource ? [resource] : []))
    .flatMap((item) => item.equipment)
    .filter((item, index, all) => all.indexOf(item) === index)
    .slice(0, 3);
  const staff = (resources || (resource ? [resource] : []))
    .flatMap((item) => item.supportingStaff)
    .filter((item, index, all) => all.indexOf(item) === index)
    .slice(0, 2);

  return (
    <article className="group overflow-hidden rounded-2xl border border-[#E5EAE9] bg-white shadow-[0_1px_2px_rgba(16,42,54,0.04)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(16,42,54,0.08)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#DDF3EE]">
        {cover ? (
          <Image
            src={cover.url}
            alt={cover.alt}
            fill
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
            sizes="(max-width:768px) 100vw, 33vw"
          />
        ) : null}
        <button
          type="button"
          onClick={onToggleSave}
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#102A36] shadow-sm backdrop-blur transition hover:bg-white"
          aria-label={saved ? "Remove saved clinic" : "Save clinic"}
        >
          <Heart
            className={`h-4 w-4 ${saved ? "fill-[#087F78] text-[#087F78]" : ""}`}
          />
        </button>
        {clinic.verificationStatus === "verified" ? (
          <Badge className="absolute left-3 top-3" variant="dark">
            Verified clinic
          </Badge>
        ) : null}
      </div>
      <div className="space-y-3 p-5">
        <div>
          <Link
            href={`/clinics/${clinic.slug}${hrefSuffix}`}
            className="text-lg font-semibold text-[#102A36] transition hover:text-[#087F78]"
          >
            {clinic.name}
          </Link>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-[#64748B]">
            <MapPin className="h-3.5 w-3.5" />
            {clinic.area}, {clinic.city}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {clinic.specialties.map((specialty) => (
            <Badge key={specialty} variant="secondary">
              {specialty}
            </Badge>
          ))}
        </div>
        {publishedReviewCount ? (
          <p className="flex items-center gap-1.5 text-sm text-[#102A36]">
            <Star className="h-3.5 w-3.5 fill-[#087F78] text-[#087F78]" />
            {publishedRating == null ? "No published rating yet" : publishedRating.toFixed(1)}
            <span className="text-[#64748B]">({publishedReviewCount} demonstration reviews)</span>
          </p>
        ) : (
          <p className="text-sm text-[#64748B]">New profile · no published reviews yet</p>
        )}
        {recommendationPercent != null ? (
          <p className="text-sm text-[#64748B]">{recommendationPercent}% would work here again</p>
        ) : null}
        <p className="text-sm text-[#64748B]">
          {equipment.join(" · ") || clinic.amenities.slice(0, 3).join(" · ")}
        </p>
        <p className="text-sm text-[#64748B]">
          {staff.length ? `Staff: ${staff.join(", ")}` : "Staff available on request"}
        </p>
        <p className="text-sm text-[#64748B]">
          {requestedDate ? "Selected date" : "Next open session"}: {nextOpenSession(clinic, requestedDate)}
        </p>
        {matchNotes && matchNotes.length > 0 ? (
          <ul className="space-y-1 text-xs text-[#087F78]">
            {matchNotes.map((note) => <li key={note}>{note}</li>)}
          </ul>
        ) : null}
        <div className="flex items-end justify-between border-t border-[#E5EAE9] pt-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-[#64748B]">From</p>
            <p className="text-base font-semibold text-[#102A36]">
              {formatPKR(resource?.hourlyPrice ?? 0)}
              <span className="text-sm font-normal text-[#64748B]"> / hour</span>
            </p>
          </div>
          <p className="text-xs text-[#087F78]">
            {clinic.bookingMode === "instant" ? "Instant request" : "Approval required"}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={`/clinics/${clinic.slug}${hrefSuffix}`} className="text-sm font-medium text-[#087F78] hover:underline">
            View clinic
          </Link>
          {compareHref ? (
            <Link href={compareHref} className="text-sm text-[#087F78] hover:underline">
              {compared ? "Remove from comparison" : "Add to comparison"}
            </Link>
          ) : compared ? (
            <span className="text-sm text-[#64748B]">Selected for comparison</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
