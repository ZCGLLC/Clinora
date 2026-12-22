"use client";

import { useState } from "react";
import { advanceDemoReport } from "@/lib/actions/reviews";
import { Button } from "@/components/ui/button";

export function ReportModeration({
  reports,
}: {
  reports: { id: string; reason: string; status: string; details: string; seriousSafety: boolean }[];
}) {
  const [notice, setNotice] = useState("");
  if (reports.length === 0) {
    return <p className="text-sm text-[#64748B]">No demonstration review reports yet.</p>;
  }
  return (
    <div className="space-y-3">
      {reports.map((report) => (
        <article key={report.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
          <p className="font-medium text-[#102A36]">{report.reason}</p>
          <p className="text-sm text-[#64748B]">Status: {report.status.replaceAll("_", " ")}</p>
          <p className="mt-1 text-sm text-[#64748B]">{report.details || "No additional details."}</p>
          {report.seriousSafety ? <p className="mt-1 text-sm text-[#B45309]">Private safety pathway</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={async () => {
              const result = await advanceDemoReport(report.id, "under_review");
              setNotice(result.ok ? "Marked under review." : result.error || "Unable to update.");
            }}>Mark under review</Button>
            <Button type="button" size="sm" variant="outline" onClick={async () => {
              const result = await advanceDemoReport(report.id, "dismissed");
              setNotice(result.ok ? "Report dismissed. The review stays published." : result.error || "Unable to update.");
            }}>Dismiss</Button>
            <Button type="button" size="sm" onClick={async () => {
              const result = await advanceDemoReport(report.id, "resolved");
              setNotice(result.ok ? "Report resolved." : result.error || "Unable to update.");
            }}>Resolve</Button>
          </div>
        </article>
      ))}
      {notice ? <p className="text-sm text-[#102A36]">{notice}</p> : null}
    </div>
  );
}
