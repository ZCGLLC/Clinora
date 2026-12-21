"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatPKR } from "@/lib/utils";
import type { Clinic, ClinicResource } from "@/types";

export function ClinicCard({
  clinic,
  resource,
  saved,
  onToggleSave,
}: {
  clinic: Clinic;
  resource?: ClinicResource;
  saved?: boolean;
  onToggleSave?: () => void;
}) {
  const cover =
    clinic.photos.find((p) => p.id === clinic.coverPhotoId) || clinic.photos[0];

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
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#102A36] shadow-sm backdrop-blur transition hover:bg-white"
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
            href={`/clinics/${clinic.slug}`}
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
        <p className="line-clamp-2 text-sm text-[#64748B]">
          {clinic.amenities.slice(0, 4).join(" · ")}
        </p>
        <div className="flex items-end justify-between border-t border-[#E5EAE9] pt-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-[#64748B]">
              From
            </p>
            <p className="text-base font-semibold text-[#102A36]">
              {formatPKR(resource?.hourlyPrice ?? 0)}
              <span className="text-sm font-normal text-[#64748B]"> / hour</span>
            </p>
          </div>
          <p className="text-xs text-[#087F78]">
            {resource?.available ? "Available to request" : "Check dates"}
          </p>
        </div>
      </div>
    </article>
  );
}
