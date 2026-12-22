import { AREA_COORDINATES } from "@/lib/demo/constants";
import { distanceKm } from "@/lib/demo/distance";
import {
  clinicHoursForDate,
  dateKeyInKarachi,
  isClinicOpenOnDate,
  practitionerAvailableForSession,
  resourceHasConflict,
  sessionWithinHours,
} from "@/lib/demo/hours";
import { lowestStartingPrice } from "@/lib/demo/pricing";
import type {
  Booking,
  Clinic,
  ClinicResource,
  Opportunity,
  PractitionerProfile,
} from "@/types";

export type SearchParams = Record<string, string | undefined>;

export interface ClinicSearchResult {
  clinic: Clinic;
  resources: ClinicResource[];
  startingPrice: number;
  nextAvailable?: string;
}

export function matchesLocation(haystack: string, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q || q === "karachi" || q === "any") return true;
  return haystack.toLowerCase().includes(q);
}

export function filterClinics(input: {
  clinics: Clinic[];
  resources: ClinicResource[];
  bookings: Booking[];
  params: SearchParams;
}): ClinicSearchResult[] {
  const params = input.params;
  const location = params.location || params.city || params.area || "";
  const specialty = params.specialty || "";
  const date = params.date || "";
  const minPrice = params.minPrice ? Number(params.minPrice) : undefined;
  const maxPrice = params.maxPrice ? Number(params.maxPrice) : undefined;
  const equipment = (params.equipment || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const staff = params.staff || "";
  const verifiedOnly = params.verified === "1" || params.verified === "true";
  const parking = params.parking === "1" || params.parking === "true";
  const bookingMode = params.bookingMode || "";
  const facility = params.facility || "";
  const duration = params.duration || "";
  const startTime = params.start || "";
  const endTime = params.end || "";
  const service = (params.service || "").toLowerCase();

  const results = input.clinics
    .filter((clinic) => clinic.published && clinic.verificationStatus === "verified")
    .map((clinic) => {
      const resources = input.resources.filter(
        (resource) => resource.clinicId === clinic.id && resource.available,
      );
      return {
        clinic,
        resources,
        startingPrice: lowestStartingPrice(resources),
        nextAvailable: date || undefined,
      } satisfies ClinicSearchResult;
    })
    .filter(({ clinic, resources, startingPrice }) => {
      if (resources.length === 0) return false;
      if (location && !matchesLocation(`${clinic.area} ${clinic.city} ${clinic.address}`, location)) {
        return false;
      }
      if (specialty && specialty !== "Any" && !clinic.specialties.includes(specialty as Clinic["specialties"][number])) {
        return false;
      }
      if (minPrice !== undefined && !Number.isNaN(minPrice) && startingPrice < minPrice) return false;
      if (maxPrice !== undefined && !Number.isNaN(maxPrice) && startingPrice > maxPrice) return false;
      if (verifiedOnly && clinic.verificationStatus !== "verified") return false;
      if (parking && !clinic.parking) return false;
      if (bookingMode && clinic.bookingMode !== bookingMode) return false;
      if (facility && !(clinic.facilities || clinic.amenities).some((item) => item.toLowerCase().includes(facility.toLowerCase()))) {
        return false;
      }
      if (staff && !resources.some((resource) => resource.supportingStaff.some((item) => item.toLowerCase().includes(staff.toLowerCase())))) {
        return false;
      }
      if (equipment.length > 0) {
        const haystack = resources
          .flatMap((resource) => resource.equipment)
          .concat(clinic.amenities)
          .join(" ")
          .toLowerCase();
        if (!equipment.every((item) => haystack.includes(item.toLowerCase()))) return false;
      }
      if (service && service !== "any") {
        const dentalChair = resources.some((resource) => /chair/i.test(resource.resourceType + resource.name));
        const treatmentRoom = resources.some((resource) => /room|bay|consultation/i.test(resource.resourceType + resource.name));
        if (service.includes("chair") && !dentalChair) return false;
        if ((service.includes("room") || service.includes("dermat")) && !treatmentRoom && !dentalChair) return false;
      }
      if (date) {
        if (!isClinicOpenOnDate(clinic, date)) return false;
        const hours = clinicHoursForDate(clinic, date);
        if (startTime && endTime && !sessionWithinHours(hours, startTime, endTime)) return false;
        if (duration) {
          const hoursNeeded = Number(duration);
          if (hours && hoursNeeded > 0) {
            const availableMinutes =
              Number(hours.end.slice(0, 2)) * 60 - Number(hours.start.slice(0, 2)) * 60;
            if (availableMinutes < hoursNeeded * 60) return false;
          }
        }
        const startAt = `${date}T${startTime || hours?.start || "09:00"}:00+05:00`;
        const endAt = `${date}T${endTime || hours?.end || "17:00"}:00+05:00`;
        const openResources = resources.filter(
          (resource) => !resourceHasConflict(input.bookings, resource.id, startAt, endAt) || !startTime,
        );
        if (startTime && endTime) {
          const free = resources.filter(
            (resource) => !resourceHasConflict(input.bookings, resource.id, startAt, endAt),
          );
          if (free.length === 0) return false;
        } else if (openResources.length === 0 && startTime) {
          return false;
        }
      }
      return true;
    });

  return sortClinics(results, params.sort, location);
}

export function sortClinics(
  results: ClinicSearchResult[],
  sort?: string,
  location?: string,
): ClinicSearchResult[] {
  const copy = [...results];
  switch (sort) {
    case "price-asc":
    case "price":
      return copy.sort((a, b) => a.startingPrice - b.startingPrice);
    case "price-desc":
      return copy.sort((a, b) => b.startingPrice - a.startingPrice);
    case "rating":
      return copy.sort((a, b) => (b.clinic.rating || 0) - (a.clinic.rating || 0));
    case "availability":
      return copy.sort((a, b) => (a.nextAvailable || "").localeCompare(b.nextAvailable || ""));
    case "distance": {
      const origin = AREA_COORDINATES[location || ""] || { lat: 24.86, lng: 67.01 };
      return copy.sort(
        (a, b) =>
          distanceKm(origin, { lat: a.clinic.latitude, lng: a.clinic.longitude }) -
          distanceKm(origin, { lat: b.clinic.latitude, lng: b.clinic.longitude }),
      );
    }
    default:
      return copy.sort((a, b) => {
        if (a.clinic.name === "Dental 7 Aesthetics") return -1;
        if (b.clinic.name === "Dental 7 Aesthetics") return 1;
        return (b.clinic.rating || 0) - (a.clinic.rating || 0);
      });
  }
}

export function filterPractitioners(
  practitioners: PractitionerProfile[],
  params: SearchParams,
): PractitionerProfile[] {
  const location = params.location || params.city || "";
  const specialty = params.specialty || "";
  const subspecialty = params.subspecialty || "";
  const procedure = params.procedure || params.service || "";
  const qualification = params.qualification || "";
  const minExperience = params.minExperience ? Number(params.minExperience) : undefined;
  const verifiedExperience = params.verifiedExperience === "1";
  const language = params.language || "";
  const verified = params.verified === "1";
  const date = params.date || "";
  const maxRate = params.maxRate ? Number(params.maxRate) : undefined;
  const minRate = params.minRate ? Number(params.minRate) : undefined;
  const travel = params.travel ? Number(params.travel) : undefined;

  return practitioners.filter((practitioner) => {
    if (practitioner.verificationStatus !== "verified" || !practitioner.publicConsent) return false;
    if (
      location &&
      !matchesLocation(
        `${practitioner.city} ${practitioner.preferredLocations.join(" ")}`,
        location,
      )
    ) {
      return false;
    }
    if (specialty && specialty !== "Any" && practitioner.primarySpecialty !== specialty) {
      if (!(specialty === "Aesthetic Medicine" && practitioner.primarySpecialty === "Dermatology")) {
        return false;
      }
    }
    if (subspecialty && !practitioner.subspecialties.some((item) => item.toLowerCase().includes(subspecialty.toLowerCase()))) {
      return false;
    }
    if (procedure && procedure !== "Any" && !practitioner.procedures.some((item) => item.name.toLowerCase().includes(procedure.toLowerCase()))) {
      return false;
    }
    if (qualification && !`${practitioner.education} ${practitioner.designation || ""}`.toLowerCase().includes(qualification.toLowerCase())) {
      return false;
    }
    if (minExperience !== undefined && practitioner.yearsExperience < minExperience) return false;
    if (verifiedExperience && !practitioner.procedures.some((item) => item.source === "verified")) return false;
    if (language && !(practitioner.languages || []).some((item) => item.toLowerCase() === language.toLowerCase())) return false;
    if (verified && practitioner.verificationStatus !== "verified") return false;
    if (maxRate !== undefined && (practitioner.hourlyRateExpectation || 0) > maxRate) return false;
    if (minRate !== undefined && (practitioner.hourlyRateExpectation || 0) < minRate) return false;
    if (travel !== undefined && practitioner.travelRadiusKm < travel) return false;
    if (date) {
      const startAt = `${date}T${params.start || "10:00"}:00+05:00`;
      const endAt = `${date}T${params.end || "12:00"}:00+05:00`;
      if (!practitionerAvailableForSession(practitioner.availability, startAt, endAt)) return false;
    }
    return true;
  });
}

export function filterOpportunities(input: {
  opportunities: Opportunity[];
  clinics: Clinic[];
  params: SearchParams;
}): Array<{ opportunity: Opportunity; clinic?: Clinic }> {
  const params = input.params;
  const location = params.location || params.city || params.area || "";
  const specialty = params.specialty || "";
  const procedure = params.procedure || params.service || "";
  const date = params.date || "";
  const minPay = params.minPay ? Number(params.minPay) : undefined;
  const maxPay = params.maxPay ? Number(params.maxPay) : undefined;
  const minExperience = params.minExperience ? Number(params.minExperience) : undefined;
  const duration = params.duration ? Number(params.duration) : undefined;
  const recurring = params.recurring === "1";
  const shortNotice = params.shortNotice === "1";
  const oneTime = params.oneTime === "1";

  const rows = input.opportunities
    .filter((opportunity) => opportunity.status === "open")
    .map((opportunity) => ({
      opportunity,
      clinic: input.clinics.find((clinic) => clinic.id === opportunity.clinicId),
    }))
    .filter(({ opportunity, clinic }) => {
      if (location && clinic && !matchesLocation(`${clinic.area} ${clinic.city}`, location)) return false;
      if (location && !clinic) return false;
      if (specialty && specialty !== "Any" && opportunity.specialty !== specialty) {
        if (!(specialty === "Aesthetic Medicine" && opportunity.specialty === "Dermatology")) return false;
      }
      if (
        procedure &&
        procedure !== "Any" &&
        !opportunity.procedureCategory.toLowerCase().includes(procedure.toLowerCase()) &&
        !procedure.toLowerCase().includes(opportunity.procedureCategory.toLowerCase())
      ) {
        const generic = ["chair rental", "visiting assignment", "coverage", "treatment room"];
        if (!generic.includes(procedure.toLowerCase())) return false;
      }
      if (date && dateKeyInKarachi(opportunity.startAt) !== date) return false;
      if (minPay !== undefined && opportunity.compensation < minPay) return false;
      if (maxPay !== undefined && opportunity.compensation > maxPay) return false;
      if (minExperience !== undefined && opportunity.experienceYearsRequired < minExperience) return false;
      if (duration !== undefined && opportunity.durationHours !== duration) return false;
      if (recurring && !opportunity.recurring) return false;
      if (shortNotice && !opportunity.shortNotice) return false;
      if (oneTime && opportunity.recurring) return false;
      if (params.start && timeStartsAfter(opportunity, params.start) === false) return false;
      if (params.end && timeEndsBefore(opportunity, params.end) === false) return false;
      return true;
    });

  return sortOpportunities(rows, params.sort, location);
}

function opportunityClock(value: string): string {
  return new Date(value).toLocaleTimeString("en-GB", {
    timeZone: "Asia/Karachi",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function timeStartsAfter(opportunity: Opportunity, start: string): boolean {
  return opportunityClock(opportunity.startAt) >= start;
}

function timeEndsBefore(opportunity: Opportunity, end: string): boolean {
  return opportunityClock(opportunity.endAt) <= end;
}

export function sortOpportunities(
  rows: Array<{ opportunity: Opportunity; clinic?: Clinic }>,
  sort?: string,
  location?: string,
) {
  const copy = [...rows];
  switch (sort) {
    case "recent":
      return copy.sort((a, b) => b.opportunity.createdAt.localeCompare(a.opportunity.createdAt));
    case "pay":
      return copy.sort((a, b) => b.opportunity.compensation - a.opportunity.compensation);
    case "soonest":
      return copy.sort((a, b) => a.opportunity.startAt.localeCompare(b.opportunity.startAt));
    case "distance": {
      const origin = AREA_COORDINATES[location || ""] || { lat: 24.86, lng: 67.01 };
      return copy.sort((a, b) => {
        const da = a.clinic ? distanceKm(origin, { lat: a.clinic.latitude, lng: a.clinic.longitude }) : 999;
        const db = b.clinic ? distanceKm(origin, { lat: b.clinic.latitude, lng: b.clinic.longitude }) : 999;
        return da - db;
      });
    }
    default:
      return copy.sort((a, b) => a.opportunity.startAt.localeCompare(b.opportunity.startAt));
  }
}
