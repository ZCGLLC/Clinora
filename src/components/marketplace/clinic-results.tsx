"use client";

import { useMemo, useState } from "react";
import { ClinicCard } from "@/components/marketplace/clinic-card";
import { DemoMap } from "@/components/marketplace/demo-map";
import type { Clinic, ClinicResource } from "@/types";

export function ClinicResults({
  rows,
  view,
  date,
  detailQuery,
  compare,
  compareBase,
}: {
  rows: Array<{
    clinic: Clinic;
    resource?: ClinicResource;
    resources: ClinicResource[];
    publishedRating?: number | null;
    publishedReviewCount?: number;
    recommendationPercent?: number | null;
    matchNotes?: string[];
  }>;
  view?: string;
  date?: string;
  detailQuery?: string;
  compare?: string[];
  compareBase?: string;
}) {
  const [saved, setSaved] = useState<string[]>([]);
  const clinics = useMemo(() => rows.map((row) => row.clinic), [rows]);
  const suffix = detailQuery ? `?${detailQuery}` : date ? `?date=${date}` : "";

  if (view === "map") {
    return <DemoMap clinics={clinics} />;
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map(({ clinic, resource, resources, publishedRating, publishedReviewCount, recommendationPercent, matchNotes }) => {
        const selected = compare?.includes(clinic.id) ?? false;
        const next = selected
          ? (compare || []).filter((id) => id !== clinic.id)
          : (compare || []).length >= 3
            ? compare || []
            : [...(compare || []), clinic.id];
        const compareHref = compareBase
          ? `${compareBase}${compareBase.includes("?") ? "&" : "?"}compare=${next.join(",")}`
          : undefined;
        const safeCompareHref = next.length === 0 && compareBase ? compareBase : compareHref;
        return (
        <ClinicCard
          key={clinic.id}
          clinic={clinic}
          resource={resource}
          resources={resources}
          saved={saved.includes(clinic.id)}
          hrefSuffix={suffix}
          requestedDate={date}
          publishedRating={publishedRating}
          publishedReviewCount={publishedReviewCount}
          recommendationPercent={recommendationPercent}
          compareHref={!selected && (compare || []).length >= 3 ? undefined : safeCompareHref}
          compared={selected}
          matchNotes={matchNotes}
          onToggleSave={() =>
            setSaved((current) =>
              current.includes(clinic.id)
                ? current.filter((id) => id !== clinic.id)
                : [...current, clinic.id],
            )
          }
        />
        );
      })}
    </div>
  );
}
