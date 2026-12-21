import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatPKR, initials } from "@/lib/utils";
import { getPractitionerById } from "@/lib/demo/queries";

export default async function ProfessionalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getPractitionerById(id);
  if (!data || !data.public) notFound();
  const { practitioner, reviews } = data;

  return (
    <div className="container-page py-12 md:py-16">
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
            {practitioner.education} · {practitioner.yearsExperience} years experience
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Badge>{practitioner.primarySpecialty}</Badge>
            <Badge variant="success">Verified</Badge>
            {practitioner.isDemo ? <Badge variant="warning">Demo profile</Badge> : null}
          </div>
          <div className="mt-6 grid gap-2">
            <Button asChild><Link href="/login">Invite to Opportunity</Link></Button>
            <Button asChild variant="outline"><Link href="/login">Message</Link></Button>
          </div>
          <dl className="mt-8 space-y-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-[#64748B]">Locations</dt><dd className="text-right text-[#102A36]">{practitioner.preferredLocations.join(", ")}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#64748B]">Travel radius</dt><dd className="text-[#102A36]">{practitioner.travelRadiusKm} km</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[#64748B]">Expected rate</dt><dd className="text-[#102A36]">{practitioner.hourlyRateExpectation ? formatPKR(practitioner.hourlyRateExpectation) + "/hr" : "On request"}</dd></div>
          </dl>
        </aside>

        <div className="space-y-10">
          <section>
            <h2 className="text-xl font-semibold text-[#102A36]">Biography</h2>
            <p className="mt-3 leading-relaxed text-[#475569]">{practitioner.bio}</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-[#102A36]">Verified credentials summary</h2>
            <p className="mt-3 text-sm text-[#64748B]">
              Registration and qualification documents were reviewed manually. Private identity documents, registration evidence files and references are not displayed publicly.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-[#102A36]">Procedural expertise</h2>
            <div className="mt-4 space-y-3">
              {practitioner.procedures.map((proc) => (
                <div key={proc.id} className="rounded-2xl border border-[#E5EAE9] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium text-[#102A36]">{proc.name}</p>
                    <Badge variant={proc.source === "verified" ? "success" : "secondary"}>
                      {proc.source === "verified" ? "Verified experience" : "Self-reported"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-[#64748B]">{proc.yearsExperience} years · {proc.specialty}</p>
                </div>
              ))}
            </div>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-[#102A36]">Experience timeline</h2>
            <div className="mt-4 space-y-3">
              {practitioner.employmentHistory.map((job) => (
                <div key={job.id} className="rounded-2xl border border-[#E5EAE9] p-4">
                  <p className="font-medium text-[#102A36]">{job.position}</p>
                  <p className="text-sm text-[#64748B]">{job.organization}</p>
                  <p className="mt-2 text-sm text-[#64748B]">{job.responsibilities}</p>
                </div>
              ))}
            </div>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-[#102A36]">Reviews</h2>
            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-[#64748B]">No published reviews yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {reviews.map((review) => (
                  <div key={review.id} className="rounded-2xl border border-[#E5EAE9] p-4">
                    <p className="text-sm font-medium text-[#102A36]">{review.rating}/5</p>
                    <p className="mt-1 text-sm text-[#64748B]">{review.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
