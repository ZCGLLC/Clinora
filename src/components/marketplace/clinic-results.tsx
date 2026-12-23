"use client";

import { useMemo, useState } from "react";
import { ClinicCard } from "@/components/marketplace/clinic-card";
import { DemoMap } from "@/components/marketplace/demo-map";
import type { Clinic, ClinicResource } from "@/types";

export function ClinicResults({
  rows,
  view,
  date,
  compare,
  compareBase,
}: {
  rows: Array<{
    clinic: Clinic;
    resource?: ClinicResource;
    resources: ClinicResource[];
    publishedRating?: number | null;
    publishedReviewCount?: number;
    matchNotes?: string[];
  }>;
  view?: string;
  date?: string;
  compare?: string[];
  compareBase?: string;
}) {
  const [saved, setSaved] = useState<string[]>([]);
  const clinics = useMemo(() => rows.map((row) => row.clinic), [rows]);
  const suffix = date ? `?date=${date}` : "";

  if (view === "map") {
    return <DemoMap clinics={clinics} />;
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map(({ clinic, resource, resources, publishedRating, publishedReviewCount, matchNotes }) => {
        const selected = compare?.includes(clinic.id) ?? false;
        const next = selected
          ? (compare || []).filter((id) => id !== clinic.id)
          : (compare || []).length >= 3
            ? compare || []
            : [...(compare || []), clinic.id];
        const compareHref = compareBase
          ? `${compareBase}${compareBase.includes("?") ? "&" : "?"}compare=${next.join(",")}`
          : undefined;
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
          compareHref={!selected && (compare || []).length >= 3 ? undefined : compareHref}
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
