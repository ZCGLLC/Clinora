import "server-only";
import { getDemoStore } from "@/lib/demo/store";
import type {
  Clinic,
  ClinicResource,
  Opportunity,
  PractitionerProfile,
} from "@/types";

export async function getPublishedClinics(): Promise<
  Array<{ clinic: Clinic; resource?: ClinicResource }>
> {
  const store = await getDemoStore();
  return store.clinics
    .filter((c) => c.published && c.verificationStatus === "verified")
    .map((clinic) => ({
      clinic,
      resource: store.resources.find((r) => r.clinicId === clinic.id),
    }));
}

export async function getClinicBySlug(slug: string) {
  const store = await getDemoStore();
  const clinic = store.clinics.find((c) => c.slug === slug);
  if (!clinic) return null;
  const resources = store.resources.filter((r) => r.clinicId === clinic.id);
  const reviews = store.reviews.filter(
    (r) => r.toEntityType === "clinic" && r.toEntityId === clinic.id && r.published,
  );
  return { clinic, resources, reviews, store };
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
    .filter((o) => o.status === "open")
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
