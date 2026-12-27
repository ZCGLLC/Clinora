import Link from "@/components/ui/link";
import { CalendarDays, Clock3, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatPKR, formatSessionRange } from "@/lib/utils";
import { formatHours, formatYears } from "@/lib/format";
import type { Clinic, Opportunity } from "@/types";

export function OpportunityCard({
  opportunity,
  clinic,
  statusLabel = "Open",
}: {
  opportunity: Opportunity;
  clinic?: Clinic;
  statusLabel?: string;
}) {
  return (
    <article className="rounded-2xl border border-[#E5EAE9] bg-white p-5 shadow-[0_1px_2px_rgba(16,42,54,0.04)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(16,42,54,0.08)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{opportunity.specialty}</Badge>
            <Badge>{statusLabel}</Badge>
            {clinic?.verificationStatus === "verified" ? <Badge variant="success">Verified clinic</Badge> : null}
            {opportunity.shortNotice ? <Badge variant="warning">Short notice</Badge> : null}
            {opportunity.recurring ? <Badge>Recurring</Badge> : null}
          </div>
          <Link
            href={`/opportunities/${opportunity.id}`}
            className="mt-3 block text-lg font-semibold text-[#102A36] hover:text-[#087F78]"
          >
            {opportunity.title}
          </Link>
          <p className="mt-1 text-sm text-[#64748B]">{clinic?.name ?? "Clinic"}</p>
        </div>
        <p className="text-right">
          <span className="block text-lg font-semibold text-[#102A36]">
            {formatPKR(opportunity.compensation)}
          </span>
          <span className="text-xs text-[#64748B]">offered</span>
        </p>
      </div>
      <div className="mt-4 grid gap-2 text-sm text-[#64748B]">
        <p className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#087F78]" />
          {clinic ? `${clinic.area}, ${clinic.city}` : "Pakistan"}
        </p>
        <p className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-[#087F78]" />
          {formatSessionRange(opportunity.startAt, opportunity.endAt)}
        </p>
        <p className="flex items-center gap-2">
          <Clock3 className="h-4 w-4 text-[#087F78]" />
          {formatHours(opportunity.durationHours)} · {opportunity.procedureCategory} · {formatYears(opportunity.experienceYearsRequired)} or more
        </p>
        <p>Apply by {formatDateTime(opportunity.applicationDeadline)}</p>
        <p>Equipment: {opportunity.equipmentProvided.slice(0, 3).join(", ")}</p>
        <Link href={`/opportunities/${opportunity.id}`} className="font-medium text-[#087F78] hover:underline">
          View opportunity
        </Link>
      </div>
    </article>
  );
}
