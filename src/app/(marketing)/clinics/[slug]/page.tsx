import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import { BookingPanel } from "@/components/marketplace/booking-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatPKR } from "@/lib/utils";
import { getClinicBySlug } from "@/lib/demo/queries";

export default async function ClinicDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getClinicBySlug(slug);
  if (!data) notFound();
  const { clinic, resources, reviews } = data;
  return (
    <div className="pb-28 lg:pb-16">
      <div className="container-page py-8">
        <div className="grid gap-3 md:grid-cols-2">
          {clinic.photos.map((photo) => (
            <div key={photo.id} className="relative aspect-[16/11] overflow-hidden rounded-2xl bg-[#DDF3EE]">
              <Image src={photo.url} alt={photo.alt} fill className="object-cover" sizes="(max-width:768px) 100vw, 50vw" />
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1.4fr_0.8fr]">
          <div>
            <div className="flex flex-wrap gap-2">
              {clinic.specialties.map((s) => (
                <Badge key={s}>{s}</Badge>
              ))}
              {clinic.verificationStatus === "verified" ? <Badge variant="success">Verified clinic</Badge> : null}
              {clinic.isDemo ? <Badge variant="warning">Demonstration data</Badge> : null}
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#102A36] md:text-4xl">{clinic.name}</h1>
            <p className="mt-2 flex items-center gap-2 text-[#64748B]">
              <MapPin className="h-4 w-4" /> {clinic.address}, {clinic.area}, {clinic.city}
            </p>
            <p className="mt-6 leading-relaxed text-[#475569]">{clinic.description}</p>

            <section className="mt-10">
              <h2 className="text-xl font-semibold text-[#102A36]">Amenities & equipment</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {clinic.amenities.map((a) => (
                  <Badge key={a} variant="secondary">{a}</Badge>
                ))}
              </div>
            </section>

            <section className="mt-10">
              <h2 className="text-xl font-semibold text-[#102A36]">Bookable resources</h2>
              <div className="mt-4 space-y-4">
                {resources.map((resource) => (
                  <div key={resource.id} className="rounded-2xl border border-[#E5EAE9] p-5">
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
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-10">
              <h2 className="text-xl font-semibold text-[#102A36]">Operating hours</h2>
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
              <h2 className="text-xl font-semibold text-[#102A36]">Policies</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#64748B]">{clinic.cancellationPolicy}</p>
            </section>

            <section className="mt-10">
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

          <div>
            <div className="hidden lg:sticky lg:top-24 lg:block">
              <BookingPanel clinicId={clinic.id} resources={resources} />
              <Button asChild variant="outline" className="mt-3 w-full">
                <Link href="/login">Contact Clinic</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5EAE9] bg-white p-4 lg:hidden">
        <BookingPanel clinicId={clinic.id} resources={resources} />
      </div>
    </div>
  );
}
