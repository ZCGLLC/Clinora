import "server-only";
import { lowestStartingPrice } from "@/lib/demo/pricing";
import { getDemoStore } from "@/lib/demo/store";
import { isOpportunityPubliclyOpen } from "@/lib/opportunities/lifecycle";
import type {
  Clinic,
  ClinicResource,
  Opportunity,
  PractitionerProfile,
  PublicBookingSlot,
} from "@/types";

export async function getPublishedClinics(): Promise<
  Array<{ clinic: Clinic; resource?: ClinicResource; resources: ClinicResource[] }>
> {
  const store = await getDemoStore();
  return store.clinics
    .filter((c) => c.published && c.verificationStatus === "verified")
    .map((clinic) => {
      const resources = store.resources.filter((r) => r.clinicId === clinic.id);
      const available = resources.filter((r) => r.available);
      const cheapest = [...(available.length ? available : resources)].sort(
        (a, b) => a.hourlyPrice - b.hourlyPrice,
      )[0];
      return { clinic, resource: cheapest, resources };
    });
}

export async function getClinicBySlug(slug: string) {
  const store = await getDemoStore();
  const clinic = store.clinics.find((c) => c.slug === slug);
  if (!clinic) return null;
  const resources = store.resources.filter((r) => r.clinicId === clinic.id);
  const reviews = store.reviews.filter(
    (r) => r.toEntityType === "clinic" && r.toEntityId === clinic.id && r.published,
  );
  const bookings: PublicBookingSlot[] = store.bookings
    .filter((booking) => booking.clinicId === clinic.id)
    .map((booking) => ({
      resourceId: booking.resourceId,
      startAt: booking.startAt,
      endAt: booking.endAt,
      status: booking.status,
    }));
  const similar = store.clinics
    .filter(
      (item) =>
        item.id !== clinic.id &&
        item.published &&
        item.verificationStatus === "verified" &&
        item.specialties.some((specialty) => clinic.specialties.includes(specialty)),
    )
    .sort((a, b) => Number(b.area === clinic.area) - Number(a.area === clinic.area))
    .slice(0, 3)
    .map((item) => ({
      clinic: item,
      startingPrice: lowestStartingPrice(store.resources.filter((r) => r.clinicId === item.id)),
    }));
  return { clinic, resources, reviews, bookings, similar, store };
}

export async function getPublicPractitioners(): Promise<PractitionerProfile[]> {
  const store = await getDemoStore();
  return store.practitioners.filter(
    (p) => p.verificationStatus === "verified" && p.publicConsent,
  );
}

export async function getPractitionerById(id: string) {
  const store = await getDemoStore();
  const practitioner = store.practitioners.find((p) => p.id === id);
  if (!practitioner) return null;
  if (
    practitioner.verificationStatus !== "verified" ||
    !practitioner.publicConsent
  ) {
    return { practitioner, public: false as const, store };
  }
  const reviews = store.reviews.filter(
    (r) =>
      r.toEntityType === "practitioner" &&
      r.toEntityId === practitioner.id &&
      r.published,
  );
  return { practitioner, public: true as const, reviews, store };
}

export async function getOpenOpportunities(): Promise<
  Array<{ opportunity: Opportunity; clinic?: Clinic }>
> {
  const store = await getDemoStore();
  return store.opportunities
    .filter((o) => isOpportunityPubliclyOpen(o, store.applications))
    .map((opportunity) => ({
      opportunity,
      clinic: store.clinics.find((c) => c.id === opportunity.clinicId),
    }));
}

export async function getOpportunityById(id: string) {
  const store = await getDemoStore();
  const opportunity = store.opportunities.find((o) => o.id === id);
  if (!opportunity) return null;
  const clinic = store.clinics.find((c) => c.id === opportunity.clinicId);
  const applications = store.applications.filter(
    (a) => a.opportunityId === opportunity.id,
  );
  return { opportunity, clinic, applications, store };
}
