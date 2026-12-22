import { describe, expect, it } from "vitest";
import { scoreMatch } from "@/lib/matching/engine";
import type { Opportunity, PractitionerProfile } from "@/types";

const baseOpportunity: Opportunity = {
  id: "opp-1",
  clinicId: "clinic-1",
  title: "Visiting Endodontist Required",
  specialty: "Dentistry",
  procedureCategory: "Root canal treatment",
  requiredQualifications: ["BDS"],
  experienceYearsRequired: 3,
  startAt: new Date("2030-06-10T10:00:00+05:00").toISOString(),
  endAt: new Date("2030-06-10T12:00:00+05:00").toISOString(),
  durationHours: 2,
  compensation: 15000,
  equipmentProvided: ["Dental chair"],
  supportingStaff: ["Assistant"],
  applicationDeadline: new Date("2030-06-08T18:00:00+05:00").toISOString(),
  description: "Near Malir Cantt demonstration opportunity",
  status: "open",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  isDemo: true,
};

function makePractitioner(
  overrides: Partial<PractitionerProfile> = {},
): PractitionerProfile {
  return {
    id: "prac-1",
    userId: "user-1",
    legalName: "Sara Ahmed",
    displayName: "Dr. Sara Ahmed",
    email: "sara@example.com",
    phone: "+92 300 0000000",
    city: "Karachi",
    preferredLocations: ["Malir Cantt", "DHA"],
    profession: "Dentist",
    primarySpecialty: "Dentistry",
    subspecialties: ["Endodontics"],
    pmdcNumber: "DEMO-PMDC-1000",
    registrationExpiry: "2027-12-31",
    education: "BDS",
    institution: "Dow University",
    yearsExperience: 8,
    bio: "Demo",
    procedures: [
      {
        id: "p1",
        name: "Root canal treatment",
        specialty: "Dentistry",
        yearsExperience: 6,
        source: "verified",
      },
    ],
    employmentHistory: [],
    credentials: [],
    availability: {
      monday: [{ start: "09:00", end: "17:00" }],
      tuesday: [{ start: "09:00", end: "17:00" }],
      wednesday: [{ start: "09:00", end: "17:00" }],
      thursday: [{ start: "09:00", end: "17:00" }],
      friday: [{ start: "09:00", end: "17:00" }],
      saturday: [],
      sunday: [],
    },
    travelRadiusKm: 20,
    hourlyRateExpectation: 5000,
    willingToRentSpace: true,
    willingToAcceptVisiting: true,
    verificationStatus: "verified",
    publicConsent: true,
    profileCompletion: 100,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe("scoreMatch", () => {
  it("marks unverified practitioners as ineligible", () => {
    const result = scoreMatch(
      baseOpportunity,
      makePractitioner({ verificationStatus: "pending_review" }),
    );
    expect(result.eligible).toBe(false);
    expect(result.blockers.join(" ")).toMatch(/not been verified/i);
  });

  it("scores verified matching practitioners as eligible", () => {
    const result = scoreMatch(baseOpportunity, makePractitioner());
    expect(result.eligible).toBe(true);
    expect(result.score).toBeGreaterThan(40);
    expect(result.reasons.some((r) => /verified/i.test(r))).toBe(true);
  });

  it("blocks specialty mismatches", () => {
    const result = scoreMatch(
      baseOpportunity,
      makePractitioner({
        primarySpecialty: "Dermatology",
        subspecialties: [],
        procedures: [
          {
            id: "p2",
            name: "Acne treatment",
            specialty: "Dermatology",
            yearsExperience: 5,
            source: "self_reported",
          },
        ],
      }),
    );
    expect(result.eligible).toBe(false);
  });
});
