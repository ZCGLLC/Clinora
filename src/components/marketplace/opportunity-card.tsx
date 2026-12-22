import Link from "next/link";
import { CalendarDays, Clock3, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatPKR } from "@/lib/utils";
import type { Clinic, Opportunity } from "@/types";

export function OpportunityCard({
  opportunity,
  clinic,
}: {
  opportunity: Opportunity;
  clinic?: Clinic;
}) {
  return (
    <article className="rounded-2xl border border-[#E5EAE9] bg-white p-5 shadow-[0_1px_2px_rgba(16,42,54,0.04)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(16,42,54,0.08)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge variant="secondary">{opportunity.specialty}</Badge>
          <Link
            href={`/opportunities/${opportunity.id}`}
            className="mt-3 block text-lg font-semibold text-[#102A36] hover:text-[#087F78]"
          >
            {opportunity.title}
          </Link>
          <p className="mt-1 text-sm text-[#64748B]">
            {clinic?.name ?? "Clinic"} · Demonstration data
          </p>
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
          {clinic ? `${clinic.area}, ${clinic.city}` : "Karachi"}
        </p>
        <p className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-[#087F78]" />
          {formatDateTime(opportunity.startAt)}
        </p>
        <p className="flex items-center gap-2">
          <Clock3 className="h-4 w-4 text-[#087F78]" />
          {opportunity.durationHours} hours · {opportunity.procedureCategory}
        </p>
      </div>
    </article>
  );
}
