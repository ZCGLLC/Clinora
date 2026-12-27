import Image from "next/image";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ClinicBookingExperience } from "@/components/marketplace/clinic-booking-experience";
import { ClinicGallery } from "@/components/marketplace/clinic-gallery";
import { DemoMap } from "@/components/marketplace/demo-map";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatClinicLocation, formatPKR } from "@/lib/utils";
import { getClinicBySlug } from "@/lib/demo/queries";
import { ReputationPanel } from "@/components/reputation/reputation-panel";
import { summarizeReputation } from "@/lib/reputation/engine";
import { reputationFromStore } from "@/lib/reputation/dataset";
import { getSession } from "@/lib/auth/session";
import { OpenConversationButton } from "@/components/marketplace/open-conversation-button";

export default async function ClinicDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const data = await getClinicBySlug(slug);
  if (!data) notFound();
  const { clinic, resources, bookings, similar, store } = data;
  const reputation = summarizeReputation(reputationFromStore(store), "clinic", clinic.id);
  const session = await getSession();

  return (
    <div className="pb-28 lg:pb-16">
      <div className="container-page py-8">
        <Breadcrumbs
          items={[
            { href: "/clinics", label: "Find Clinics" },
            { label: clinic.name },
          ]}
        />
        <ClinicGallery photos={clinic.photos} />

        <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_0.8fr]">
          <div>
            <div className="flex flex-wrap gap-2">
              {clinic.specialties.map((specialty) => (
                <Badge key={specialty}>{specialty}</Badge>
              ))}
              {clinic.verificationStatus === "verified" ? <Badge variant="success">Verified clinic</Badge> : null}
              {clinic.isDemo ? <Badge variant="warning">Demo listing</Badge> : null}
            </div>
            <h1 className="mt-4 font-[family-name:var(--font-instrument)] text-4xl tracking-tight text-[#102A36]">
              {clinic.name}
            </h1>
            <p className="mt-2 flex items-center gap-2 text-[#64748B]">
              <MapPin className="h-4 w-4" />
              {formatClinicLocation(clinic.address, clinic.area, clinic.city)}
            </p>
            <p className="mt-2 text-sm text-[#102A36]">
              {reputation.overall === null ? "No published rating yet" : `${reputation.overall.toFixed(1)} overall`}
              {" · "}
              {reputation.reviewCount} published demonstration reviews
              {" · "}
              {reputation.completedEngagements} completed bookings
              {" · "}
              {reputation.recommendationPercent === null ? "Recommendation: not enough data yet" : `${reputation.recommendationPercent}% would work here again`}
            </p>
            <Link href={`/clinics/compare?ids=${clinic.id}`} className="mt-2 inline-block text-sm text-[#087F78]">Add to comparison</Link>
            {session?.roles.includes("practitioner") ? (
              <div className="mt-3">
                <OpenConversationButton
                  otherUserId={clinic.ownerUserId}
                  subject={`Inquiry · ${clinic.name}`}
                  contextType="inquiry"
                  contextId={clinic.id}
                  messagesPath="/dashboard/practitioner/messages"
                />
              </div>
            ) : null}
            <p className="mt-6 leading-relaxed text-[#475569]">{clinic.description}</p>

            <section className="mt-10">
              <h2 className="text-xl font-semibold text-[#102A36]">Facilities</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {(clinic.facilities || clinic.amenities).map((item) => (
                  <Badge key={item} variant="secondary">
                    {item}
                  </Badge>
                ))}
              </div>
            </section>

            <section className="mt-10">
              <h2 className="text-xl font-semibold text-[#102A36]">Bookable Resources</h2>
              <div className="mt-4 space-y-4">
                {resources.map((resource) => (
                  <div key={resource.id} className="rounded-2xl border border-[#E5EAE9] p-5">
                    {resource.photoUrl ? (
                      <div className="relative mb-4 aspect-[16/9] overflow-hidden rounded-xl bg-[#DDF3EE]">
                        <Image
                          src={resource.photoUrl}
                          alt={`${resource.name} at ${clinic.name}`}
                          fill
                          className="object-cover"
                          sizes="(max-width:768px) 100vw, 50vw"
                        />
                      </div>
                    ) : null}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-[#102A36]">{resource.name}</h3>
                        <p className="mt-1 text-sm text-[#64748B]">{resource.description}</p>
                      </div>
                      <p className="font-semibold text-[#102A36]">{formatPKR(resource.hourlyPrice)}/hr</p>
                    </div>
                    <p className="mt-3 text-sm text-[#64748B]">
                      Half day {formatPKR(resource.halfDayPrice)} · Full day {formatPKR(resource.fullDayPrice)}
                    </p>
                    <p className="mt-2 text-sm text-[#64748B]">Equipment: {resource.equipment.join(", ")}</p>
                    <p className="mt-1 text-sm text-[#64748B]">
                      Staff: {resource.supportingStaff.join(", ") || "None included"}
                    </p>
                    <p className="mt-1 text-sm text-[#64748B]">
                      Included consumables: {resource.includedConsumables.join(", ")}
                    </p>
                    {resource.assistantCharges ? (
                      <p className="mt-1 text-sm text-[#64748B]">
                        Optional assistant charge: {formatPKR(resource.assistantCharges)}
                      </p>
                    ) : null}
                    {resource.availableHours ? (
                      <p className="mt-1 text-sm text-[#64748B]">{resource.availableHours}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-10">
              <h2 className="text-xl font-semibold text-[#102A36]">Operating Hours</h2>
              <dl className="mt-4 grid gap-2 sm:grid-cols-2">
                {Object.entries(clinic.operatingHours).map(([day, hours]) => (
                  <div key={day} className="flex justify-between rounded-xl bg-[#FAFBFA] px-4 py-3 text-sm">
                    <dt className="capitalize text-[#64748B]">{day}</dt>
                    <dd className="font-medium text-[#102A36]">{hours}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="mt-10">
              <h2 className="text-xl font-semibold text-[#102A36]">Location</h2>
              <div className="mt-4">
                <DemoMap clinics={[clinic]} />
              </div>
            </section>

            <section className="mt-10">
              <h2 className="text-xl font-semibold text-[#102A36]">Policies</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#64748B]">{clinic.cancellationPolicy}</p>
              <p className="mt-3 text-sm leading-relaxed text-[#64748B]">{clinic.equipmentResponsibilities}</p>
              <p className="mt-3 text-sm leading-relaxed text-[#64748B]">{clinic.infectionControlNotes}</p>
            </section>

            <div id="reviews">
              <ReputationPanel
                store={store}
                targetType="clinic"
                targetId={clinic.id}
                title="Practitioner Reviews & Clinic Reputation"
                verificationLabel={clinic.verificationStatus === "verified" ? "Verified clinic" : "Verification pending"}
                memberSince={clinic.createdAt}
              />
            </div>

            {similar.length > 0 ? (
              <section className="mt-10">
                <h2 className="text-xl font-semibold text-[#102A36]">Similar Nearby Clinics</h2>
                <ul className="mt-4 space-y-2">
                  {similar.map(({ clinic: item, startingPrice }) => (
                    <li key={item.id}>
                      <Link href={`/clinics/${item.slug}`} className="text-sm text-[#087F78] hover:underline">
                        {item.name} · {item.area} · from {formatPKR(startingPrice)}/hr
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {session?.roles.includes("practitioner") ? null : (
              <Button asChild variant="outline" className="mt-8">
                <Link href="/login">Contact clinic</Link>
              </Button>
            )}
          </div>

          <div className="lg:sticky lg:top-24 lg:self-start">
            <ClinicBookingExperience
              clinic={clinic}
              resources={resources}
              bookings={bookings}
              initialDate={query.date || ""}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
