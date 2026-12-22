import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplyForm } from "@/components/marketplace/apply-form";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatPKR } from "@/lib/utils";
import { getOpportunityById } from "@/lib/demo/queries";
import { matchPractitionersToOpportunity } from "@/lib/matching/engine";

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getOpportunityById(id);
  if (!data) notFound();
  const { opportunity, clinic, store } = data;
  const matches = matchPractitionersToOpportunity(
    opportunity,
    store.practitioners.filter((p) => p.verificationStatus === "verified" && p.publicConsent),
  ).slice(0, 5);

  const facts = [
    ["Procedure", opportunity.procedureCategory],
    ["Compensation", formatPKR(opportunity.compensation)],
    ["Duration", `${opportunity.durationHours} hours`],
    ["Starts", formatDateTime(opportunity.startAt)],
    ["Deadline", formatDateTime(opportunity.applicationDeadline)],
    ["Experience required", `${opportunity.experienceYearsRequired}+ years`],
  ] as const;

  return (
    <div className="container-page py-12 md:py-16">
      <div className="grid gap-10 lg:grid-cols-[1.3fr_0.9fr]">
        <div>
          <div className="flex flex-wrap gap-2">
            <Badge>{opportunity.specialty}</Badge>
            <Badge variant="secondary">{opportunity.status}</Badge>
            {opportunity.isDemo ? <Badge variant="warning">Demonstration data</Badge> : null}
          </div>
          <h1 className="mt-4 text-3xl font-semibold text-[#102A36] md:text-4xl">{opportunity.title}</h1>
          <p className="mt-2 text-[#64748B]">
            {clinic?.name} · {clinic ? `${clinic.area}, ${clinic.city}` : "Karachi"}
          </p>
          <p className="mt-6 leading-relaxed text-[#475569]">{opportunity.description}</p>
          <dl className="mt-8 grid gap-3 sm:grid-cols-2">
            {facts.map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-[#FAFBFA] px-4 py-3">
                <dt className="text-xs uppercase tracking-wide text-[#64748B]">{label}</dt>
                <dd className="mt-1 font-medium text-[#102A36]">{value}</dd>
              </div>
            ))}
          </dl>
          <section className="mt-10">
            <h2 className="text-xl font-semibold text-[#102A36]">Requirements</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#64748B]">
              {opportunity.requiredQualifications.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </section>
          <section className="mt-10">
            <h2 className="text-xl font-semibold text-[#102A36]">Rules-based matches</h2>
            <p className="mt-2 text-sm text-[#64748B]">
              Eligibility is checked first. Scores explain fit — they are not a measure of clinical competence.
            </p>
            <div className="mt-4 space-y-3">
              {matches.map((match) => {
                const prac = store.practitioners.find((p) => p.id === match.practitionerId);
                return (
                  <div key={match.practitionerId} className="rounded-2xl border border-[#E5EAE9] p-4">
                    <div className="flex items-center justify-between gap-3">
                      <Link href={`/professionals/${match.practitionerId}`} className="font-medium text-[#102A36] hover:text-[#087F78]">
                        {prac?.displayName}
                      </Link>
                      <Badge variant={match.eligible ? "success" : "warning"}>
                        {match.eligible ? `Fit ${match.score}` : "Not eligible"}
                      </Badge>
                    </div>
                    <p className="mt-2 text-sm text-[#64748B]">
                      {match.eligible ? match.reasons.join(" ") : match.blockers.join(" ")}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
        <div className="space-y-4">
          <ApplyForm opportunityId={opportunity.id} />
          <div className="rounded-2xl border border-[#E5EAE9] bg-[#FAFBFA] p-5 text-sm text-[#64748B]">
            Equipment provided: {opportunity.equipmentProvided.join(", ")}. Supporting staff:{" "}
            {opportunity.supportingStaff.join(", ")}.
          </div>
        </div>
      </div>
    </div>
  );
}
