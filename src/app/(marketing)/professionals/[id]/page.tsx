import Image from "next/image";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatPKR, initials } from "@/lib/utils";
import { getPractitionerById } from "@/lib/demo/queries";
import { ReputationPanel } from "@/components/reputation/reputation-panel";
import { marketplaceMetrics } from "@/lib/marketplace/metrics";
import { formatHours } from "@/lib/format";
import { reputationFromStore } from "@/lib/reputation/dataset";
import type { CredentialCheckStatus } from "@/types";
import { getSession } from "@/lib/auth/session";
import { OpenConversationButton } from "@/components/marketplace/open-conversation-button";

const checkLabels: Record<string, string> = {
  identity: "Identity",
  registration: "Professional registration",
  education: "Educational qualifications",
  specialty: "Specialty certifications",
  employment: "Employment history",
  procedures: "Procedure-specific experience",
};

function statusLabel(status: CredentialCheckStatus | string) {
  return status.replaceAll("_", " ");
}

export default async function ProfessionalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getPractitionerById(id);
  if (!data || !data.public) notFound();
  const { practitioner, store } = data;
  const reputation = marketplaceMetrics(reputationFromStore(store), "practitioner", practitioner.id);
  const session = await getSession();
  const clinicOwner = Boolean(session?.roles.includes("clinic_owner"));

  return (
    <div className="container-page py-12 md:py-16">
      <Breadcrumbs items={[{ href: "/professionals", label: "Find Professionals" }, { label: practitioner.displayName }]} />
      <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="rounded-3xl border border-[#E5EAE9] bg-white p-6">
          <div className="relative mx-auto h-40 w-40 overflow-hidden rounded-3xl bg-[#DDF3EE]">
            {practitioner.photoUrl ? (
              <Image src={practitioner.photoUrl} alt={practitioner.displayName} fill className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-2xl font-semibold text-[#087F78]">
                {initials(practitioner.displayName)}
              </div>
            )}
          </div>
          <h1 className="mt-6 text-center text-2xl font-semibold text-[#102A36]">{practitioner.displayName}</h1>
          <p className="mt-1 text-center text-sm text-[#64748B]">
            {practitioner.designation || practitioner.profession} · {practitioner.yearsExperience} years
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Badge>{practitioner.primarySpecialty}</Badge>
            <Badge variant="success">Verified</Badge>
            {practitioner.isDemo ? <Badge variant="warning">Demo profile</Badge> : null}
          </div>
          <div className="mt-6 grid gap-2">
            <Button asChild><Link href={clinicOwner ? "/dashboard/clinic/opportunities" : "/login"}>{clinicOwner ? "Invite from an opportunity" : "Invite to opportunity"}</Link></Button>
            <Button asChild variant="outline"><Link href={clinicOwner ? "/dashboard/clinic/availability" : "/login"}>Request availability</Link></Button>
            {clinicOwner ? (
              <OpenConversationButton
                otherUserId={practitioner.userId}
                subject={`Inquiry · ${practitioner.displayName}`}
                contextType="inquiry"
                contextId={practitioner.id}
                messagesPath="/dashboard/clinic/messages"
              />
            ) : (
              <Button asChild variant="outline"><Link href="/login">Send message</Link></Button>
            )}
            <Button asChild variant="ghost"><Link href={`/professionals/compare?ids=${practitioner.id}`}>Compare professional</Link></Button>
          </div>
          <dl className="mt-8 space-y-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-[#64748B]">City</dt><dd>{practitioner.city}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#64748B]">Preferred locations</dt><dd className="text-right">{practitioner.preferredLocations.join(", ")}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#64748B]">Travel radius</dt><dd>{practitioner.travelRadiusKm} km</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#64748B]">Languages</dt><dd>{(practitioner.languages || []).join(", ")}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#64748B]">Expected rate</dt><dd>{practitioner.hourlyRateExpectation ? `${formatPKR(practitioner.hourlyRateExpectation)}/hr` : "On request"}</dd></div>
          </dl>
        </aside>

        <div className="space-y-10">
          <section>
            <h2 className="text-xl font-semibold text-[#102A36]">Professional Overview</h2>
            <p className="mt-3 leading-relaxed text-[#475569]">{practitioner.bio}</p>
            <p className="mt-2 text-sm text-[#64748B]">{practitioner.education} · {practitioner.institution}</p>
            <p className="mt-1 text-sm text-[#64748B]">Subspecialty: {practitioner.subspecialties.join(", ") || "Not listed"}</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#102A36]">Verification Centre</h2>
            <p className="mt-2 text-sm text-[#64748B]">
              Private identity documents and certification files are never displayed publicly.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {Object.entries(practitioner.verificationChecks || {}).map(([key, status]) => (
                <div key={key} className="flex items-center justify-between rounded-xl border border-[#E5EAE9] px-4 py-3 text-sm">
                  <span>{checkLabels[key] || key}</span>
                  <Badge variant={status === "verified" ? "success" : "secondary"}>{statusLabel(status)}</Badge>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#102A36]">Procedure-Specific Expertise</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-[#64748B]">
                    <th className="py-2 pr-4">Procedure</th>
                    <th className="py-2 pr-4">Years</th>
                    <th className="py-2 pr-4">Procedures</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">Last review</th>
                  </tr>
                </thead>
                <tbody>
                  {practitioner.procedures.map((proc) => (
                    <tr key={proc.id} className="border-t border-[#E5EAE9]">
                      <td className="py-3 pr-4 font-medium text-[#102A36]">{proc.name}</td>
                      <td className="py-3 pr-4">{proc.yearsExperience}</td>
                      <td className="py-3 pr-4">{proc.proceduresPerformed ?? "—"}</td>
                      <td className="py-3 pr-4">{proc.source === "verified" ? "Verified" : "Self-reported"}</td>
                      <td className="py-3">{proc.lastReviewedAt ? proc.lastReviewedAt.slice(0, 10) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#102A36]">Employment History</h2>
            <div className="mt-4 space-y-3">
              {practitioner.employmentHistory.map((job) => (
                <div key={job.id} className="rounded-2xl border border-[#E5EAE9] p-4">
                  <p className="font-medium text-[#102A36]">{job.position}</p>
                  <p className="text-sm text-[#64748B]">{job.organization}</p>
                  <p className="mt-1 text-sm text-[#64748B]">{job.startDate} – {job.endDate || "Present"}</p>
                  <p className="mt-2 text-sm text-[#64748B]">{job.responsibilities}</p>
                  <p className="mt-1 text-sm text-[#64748B]">Procedures: {job.proceduresPerformed.join(", ")}</p>
                  <Badge className="mt-2" variant="secondary">{statusLabel(job.verificationStatus || "self_reported")}</Badge>
                </div>
              ))}
            </div>
          </section>

          <section>
            <p className="text-sm text-[#102A36]">
              {reputation.overall === null ? "No published rating yet" : `${reputation.overall.toFixed(1)} overall`}
              {" · "}
              {reputation.reviewCount} published reviews
              {" · "}
              {reputation.completedEngagements} completed assignments
              {" · "}
              {reputation.uniqueCounterparts} clinics worked with
              {" · "}
              {reputation.recommendationPercent === null ? "Would work again: not enough data yet" : `${reputation.recommendationPercent}% would work with again`}
            </p>
            <p className="mt-2 text-sm text-[#64748B]">Marketplace ratings are separate from verified qualifications and procedure approval.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#102A36]">Professional Performance</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                ["Completed professional engagements", reputation.completedEngagements],
                ["Completed visiting assignments", reputation.completedVisitingAssignments],
                ["Unique clinics worked with", reputation.uniqueCounterparts],
                ["Repeat clinic engagement rate", reputation.repeatRate === null ? "Not enough data yet" : `${reputation.repeatRate}%`],
                ["Cancellation rate", reputation.cancellationRate === null ? "Not enough data yet" : `${reputation.cancellationRate}%`],
                ["Average response time", formatHours(reputation.responseHours)],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-2xl border border-[#E5EAE9] p-4">
                  <p className="text-sm text-[#64748B]">{label}</p>
                  <p className="mt-1 text-xl font-semibold text-[#102A36]">{value}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-[#102A36]">Availability</h2>
            <dl className="mt-4 grid gap-2 sm:grid-cols-2">
              {Object.entries(practitioner.availability).map(([day, slots]) => (
                <div key={day} className="flex justify-between rounded-xl bg-[#FAFBFA] px-4 py-3 text-sm">
                  <dt className="capitalize text-[#64748B]">{day}</dt>
                  <dd>{slots.length ? slots.map((slot: { start: string; end: string }) => `${slot.start}–${slot.end}`).join(", ") : "Unavailable"}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div id="reviews">
            <ReputationPanel
              store={store}
              targetType="practitioner"
              targetId={practitioner.id}
              title="Professional Reviews & Reputation"
              verificationLabel={practitioner.verificationStatus === "verified" ? "Verified professional" : "Verification pending"}
              memberSince={practitioner.createdAt}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
