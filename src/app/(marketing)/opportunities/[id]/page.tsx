import Link from "@/components/ui/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ApplyForm } from "@/components/marketplace/apply-form";
import { OpenConversationButton } from "@/components/marketplace/open-conversation-button";
import { applicationEligibility } from "@/lib/opportunities/eligibility";
import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatPKR } from "@/lib/utils";
import { getOpportunityById } from "@/lib/demo/queries";
import { getSession } from "@/lib/auth/session";
import { matchPractitionersToOpportunity } from "@/lib/matching/engine";
import { marketplaceMetrics } from "@/lib/marketplace/metrics";
import { reputationFromStore } from "@/lib/reputation/dataset";
import { formatHours } from "@/lib/format";
import { formatPkrFromPaisa, quoteSettlement } from "@/lib/money/settlement";
import {
  OPPORTUNITY_STATUS_LABELS,
  effectiveOpportunityStatus,
  opportunityApplicationBlock,
} from "@/lib/opportunities/lifecycle";

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getOpportunityById(id);
  if (!data) notFound();
  const { opportunity, clinic, store } = data;
  const session = await getSession();
  const showMatching =
    session?.roles.includes("clinic_owner") || session?.roles.includes("admin");
  const status = effectiveOpportunityStatus(opportunity, store.applications);
  const practitioner = session
    ? store.practitioners.find((item) => item.userId === session.userId)
    : undefined;
  const applicationBlock = opportunityApplicationBlock(opportunity, store.applications, practitioner?.id);
  const eligibility = practitioner && session
    ? applicationEligibility({
        opportunity,
        practitioner,
        clinic,
        applications: store.applications,
        actorUserId: session.userId,
      })
    : null;
  const matches = showMatching
    ? matchPractitionersToOpportunity(
        opportunity,
        store.practitioners
          .filter((p) => p.verificationStatus === "verified" && p.publicConsent)
          .map((p) => ({
            ...p,
            completedAssignments: marketplaceMetrics(reputationFromStore(store), "practitioner", p.id).completedEngagements,
          })),
        { clinic },
      ).filter((match) => match.eligible)
    : [];

  const listedQuote = quoteSettlement(opportunity.compensation);
  const facts = [
    ["Procedure", opportunity.procedureCategory],
    ["Compensation", formatPKR(opportunity.compensation)],
    ["Duration", formatHours(opportunity.durationHours)],
    ["Starts", formatDateTime(opportunity.startAt)],
    ["Ends", formatDateTime(opportunity.endAt)],
    ["Deadline", formatDateTime(opportunity.applicationDeadline)],
    ["Experience required", `${opportunity.experienceYearsRequired}+ years`],
  ] as const;

  return (
    <div className="container-page py-12 md:py-16">
      <Breadcrumbs items={[{ href: "/opportunities", label: "Find Opportunities" }, { label: opportunity.title }]} />
      <div className="grid gap-10 lg:grid-cols-[1.3fr_0.9fr]">
        <div>
          <div className="flex flex-wrap gap-2">
            <Badge>{opportunity.specialty}</Badge>
            <Badge variant="secondary">{OPPORTUNITY_STATUS_LABELS[status]}</Badge>
            {clinic?.verificationStatus === "verified" ? <Badge variant="success">Verified clinic</Badge> : null}
            {opportunity.isDemo ? <Badge variant="warning">Demo listing</Badge> : null}
          </div>
          <h1 className="mt-4 text-3xl font-semibold text-[#102A36] md:text-4xl">{opportunity.title}</h1>
          <p className="mt-2 text-[#64748B]">
            {clinic?.name} · {clinic ? `${clinic.area}, ${clinic.city}` : "Pakistan"}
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
          {listedQuote ? (
            <div className="mt-4 rounded-2xl border border-[#E5EAE9] bg-white p-4 text-sm text-[#102A36]">
              <p className="font-medium">Listed compensation before agreement</p>
              <p className="mt-2 text-[#64748B]">Posting and applying stay free. If both parties accept this listed amount, the clinic deposits {formatPkrFromPaisa(listedQuote.depositPaisa)}, including its 5% fee of {formatPkrFromPaisa(listedQuote.payerFeePaisa)}. The practitioner fee is {formatPkrFromPaisa(listedQuote.recipientFeePaisa)}, and the expected payout is {formatPkrFromPaisa(listedQuote.payoutPaisa)}. A negotiated offer replaces these figures and must be accepted again.</p>
            </div>
          ) : null}
          <section className="mt-10">
            <h2 className="text-xl font-semibold text-[#102A36]">Requirements</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#64748B]">
              {opportunity.requiredQualifications.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
            {opportunity.registrationRequirement ? (
              <p className="mt-3 text-sm text-[#64748B]">{opportunity.registrationRequirement}</p>
            ) : null}
            {opportunity.specialistQualification ? (
              <p className="mt-2 text-sm text-[#102A36]">Specialist qualification: {opportunity.specialistQualification}</p>
            ) : null}
            {opportunity.clinicalReviewNote ? (
              <p className="mt-2 text-sm text-[#B45309]">{opportunity.clinicalReviewNote}</p>
            ) : null}
          </section>
          {showMatching ? (
            <section className="mt-10">
              <h2 className="text-xl font-semibold text-[#102A36]">Why These Professionals Match</h2>
              <p className="mt-2 text-sm text-[#64748B]">
                Demonstration matching checks eligibility first. Scores describe marketplace compatibility and do not establish clinical competence. Scores are visible to clinic owners only.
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
                        <Badge variant="success">Compatibility {match.score}</Badge>
                      </div>
                      <ul className="mt-2 list-disc pl-5 text-sm text-[#64748B]">
                        {match.reasons.map((reason) => (
                          <li key={reason}>{reason}</li>
                        ))}
                      </ul>
                      <Link
                        href={`/professionals/compare?ids=${matches.slice(0, 3).map((item) => item.practitionerId).join(",")}`}
                        className="mt-3 inline-block text-sm text-[#087F78] hover:underline"
                      >
                        Compare leading candidates
                      </Link>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
        <div className="space-y-4">
          {eligibility?.existingApplicationId ? (
            <ApplyForm opportunityId={opportunity.id} existing />
          ) : eligibility && !eligibility.eligible ? (
            <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5 text-sm text-[#64748B]">
              <p className="font-medium text-[#102A36]">You cannot apply yet</p>
              <ul className="mt-2 list-disc pl-5">
                {eligibility.reasons.map((reason) => <li key={reason}>{reason}</li>)}
              </ul>
              <a className="mt-3 inline-block text-[#087F78] hover:underline" href="/dashboard/practitioner/profile">Update profile</a>
            </div>
          ) : applicationBlock ? (
            <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5 text-sm text-[#64748B]">
              {applicationBlock}
            </div>
          ) : session?.roles.includes("practitioner") ? (
            <ApplyForm opportunityId={opportunity.id} />
          ) : (
            <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5 text-sm text-[#64748B]">
              Sign in as an eligible practitioner to apply. Posting and applying stay free.
            </div>
          )}
          {clinic && session?.roles.includes("practitioner") ? (
            <OpenConversationButton
              otherUserId={clinic.ownerUserId}
              subject={`Inquiry · ${opportunity.title}`}
              contextType="opportunity"
              contextId={`${opportunity.id}:${practitioner?.id || session.userId}`}
              messagesPath="/dashboard/practitioner/messages"
            />
          ) : null}
          <div className="rounded-2xl border border-[#E5EAE9] bg-[#FAFBFA] p-5 text-sm text-[#64748B]">
            Equipment provided: {opportunity.equipmentProvided.join(", ")}. Supporting staff:{" "}
            {opportunity.supportingStaff.join(", ")}.
          </div>
        </div>
      </div>
    </div>
  );
}
