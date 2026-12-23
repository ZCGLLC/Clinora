import { AREA_COORDINATES } from "@/lib/demo/constants";
import { distanceKm } from "@/lib/demo/distance";
import { practitionerAvailableForSession } from "@/lib/demo/hours";
import type {
  Clinic,
  MatchResult,
  Opportunity,
  PractitionerProfile,
} from "@/types";

export interface MatchContext {
  clinic?: Clinic;
}

/**
 * Rules-based demonstration matching.
 * Mandatory eligibility is checked first. Scores describe marketplace
 * compatibility only and are not a measure of clinical competence.
 */
export function matchPractitionersToOpportunity(
  opportunity: Opportunity,
  practitioners: PractitionerProfile[],
  context: MatchContext = {},
): MatchResult[] {
  return practitioners
    .map((practitioner) => scoreMatch(opportunity, practitioner, context))
    .sort((a, b) => {
      if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
      return b.score - a.score;
    });
}

export function scoreMatch(
  opportunity: Opportunity,
  practitioner: PractitionerProfile,
  context: MatchContext = {},
): MatchResult {
  const blockers: string[] = [];
  const reasons: string[] = [];

  if (practitioner.verificationStatus !== "verified") {
    blockers.push("Professional registration has not been verified.");
  }
  if (!practitioner.pmdcNumber) {
    blockers.push("A professional registration number is required.");
  }
  if (practitioner.registrationExpiry && new Date(practitioner.registrationExpiry) < new Date()) {
    blockers.push("Professional registration appears expired.");
  }
  if (!practitioner.publicConsent) {
    blockers.push("Practitioner has not consented to professional discovery.");
  }
  if (!practitioner.willingToAcceptVisiting) {
    blockers.push("Practitioner is not open to visiting assignments.");
  }

  const specialtyOk =
    practitioner.primarySpecialty === opportunity.specialty ||
    practitioner.subspecialties.some((s) =>
      s.toLowerCase().includes(opportunity.specialty.toLowerCase()),
    ) ||
    (opportunity.specialty === "Aesthetic Medicine" &&
      practitioner.primarySpecialty === "Dermatology");

  if (!specialtyOk) {
    blockers.push("Primary specialty does not match the opportunity requirement.");
  }

  if (opportunity.specialistQualification) {
    const specialistEvidence = practitioner.subspecialties.some((item) =>
      opportunity.procedureCategory.toLowerCase().includes("root canal")
        ? /endodont/i.test(item)
        : practitioner.education.toLowerCase().includes(item.toLowerCase()) ||
          practitioner.subspecialties.length > 0,
    );
    if (!specialistEvidence && /endodontist/i.test(opportunity.title)) {
      blockers.push("Specialist qualification for this assignment is not listed.");
    }
  }

  const requiredEducation = opportunity.requiredQualifications.find((item) =>
    /BDS|MBBS|MDS|FCPS/i.test(item),
  );
  if (requiredEducation && !practitioner.education.toLowerCase().includes(requiredEducation.split(" ")[0].toLowerCase())) {
    const hasEquivalent =
      practitioner.education.length > 0 &&
      ((opportunity.specialty === "Dentistry" && /BDS|MDS/i.test(practitioner.education)) ||
        (opportunity.specialty !== "Dentistry" && /MBBS|FCPS/i.test(practitioner.education)));
    if (!hasEquivalent) {
      blockers.push(`Required qualification not listed: ${requiredEducation}.`);
    }
  }

  if (practitioner.yearsExperience < opportunity.experienceYearsRequired) {
    blockers.push(
      `Requires at least ${opportunity.experienceYearsRequired} years of experience.`,
    );
  }

  const procedure = practitioner.procedures.find(
    (p) =>
      p.name.toLowerCase() === opportunity.procedureCategory.toLowerCase() ||
      opportunity.procedureCategory.toLowerCase().includes(p.name.toLowerCase()) ||
      p.name.toLowerCase().includes(opportunity.procedureCategory.toLowerCase()),
  );

  if (!procedure) {
    blockers.push("No listed procedural expertise matching this opportunity.");
  } else if (procedure.yearsExperience > practitioner.yearsExperience) {
    blockers.push("Procedure experience exceeds listed professional experience.");
  }

  if (!practitionerAvailableForSession(practitioner.availability, opportunity.startAt, opportunity.endAt)) {
    blockers.push("Practitioner is not available during the requested hours.");
  }

  const clinic = context.clinic;
  if (clinic) {
    const origin = {
      lat: practitioner.latitude || AREA_COORDINATES[practitioner.preferredLocations[0]]?.lat || 24.86,
      lng: practitioner.longitude || AREA_COORDINATES[practitioner.preferredLocations[0]]?.lng || 67.01,
    };
    const km = distanceKm(origin, { lat: clinic.latitude, lng: clinic.longitude });
    const locationOk =
      practitioner.preferredLocations.some((loc) => loc.toLowerCase() === clinic.area.toLowerCase()) ||
      km <= practitioner.travelRadiusKm;
    if (!locationOk) {
      blockers.push("Clinic location is outside preferred areas and travel radius.");
    }
  }

  let score = 0;

  if (procedure?.source === "verified") {
    score += 28 + Math.min(procedure.proceduresPerformed || 0, 400) / 40;
    reasons.push(`Verified ${procedure.name.toLowerCase()} experience.`);
  } else if (procedure) {
    score += 12 + Math.min(procedure.yearsExperience, 8);
    reasons.push(`Self-reported ${procedure.name.toLowerCase()} experience.`);
  }

  if (practitioner.yearsExperience >= opportunity.experienceYearsRequired + 3) {
    score += 10 + Math.min(practitioner.yearsExperience, 20) / 5;
    reasons.push("Experience exceeds the minimum requirement.");
  } else if (practitioner.yearsExperience >= opportunity.experienceYearsRequired) {
    score += 6;
    reasons.push("Meets the minimum experience requirement.");
  }

  if (practitionerAvailableForSession(practitioner.availability, opportunity.startAt, opportunity.endAt)) {
    score += 14;
    reasons.push(`Available for the requested ${opportunity.durationHours}-hour session.`);
  }

  if (clinic) {
    const preferred = practitioner.preferredLocations.some(
      (loc) => loc.toLowerCase() === clinic.area.toLowerCase(),
    );
    if (preferred) {
      score += 10;
      reasons.push("Within preferred working locations.");
    } else {
      score += 4;
      reasons.push("Within preferred travel radius.");
    }
  }

  const offeredHourly = opportunity.compensation / Math.max(opportunity.durationHours, 1);
  if (practitioner.hourlyRateExpectation) {
    const gap = Math.abs(offeredHourly - practitioner.hourlyRateExpectation);
    if (offeredHourly >= practitioner.hourlyRateExpectation * 0.9) {
      score += 10;
      reasons.push("Compensation expectations match the offered amount.");
    } else {
      score += Math.max(0, 6 - gap / 1000);
      reasons.push("Compensation is below the stated hourly expectation.");
    }
  }

  if ((practitioner.completedAssignments || 0) > 0) {
    score += Math.min(8, practitioner.completedAssignments || 0);
    reasons.push("Relevant Clinova assignment history is on file.");
  }
  if ((practitioner.bookingReliability || 0) >= 90) {
    score += 5;
    reasons.push("Professional reliability indicators are strong.");
  }
  if ((practitioner.repeatEngagements || 0) > 0) {
    score += 3;
    reasons.push("Repeat clinic engagements have been recorded.");
  }

  const eligible = blockers.length === 0;

  return {
    practitionerId: practitioner.id,
    score: eligible ? Math.round(score * 10) / 10 : 0,
    eligible,
    reasons,
    blockers,
  };
}

export function explainMatch(result: MatchResult): string {
  if (!result.eligible) {
    return `Not eligible: ${result.blockers.join(" ")}`;
  }
  return result.reasons.join(" ");
}
