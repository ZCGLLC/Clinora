import type {
  MatchResult,
  Opportunity,
  PractitionerProfile,
} from "@/types";

/**
 * Rules-based matching engine (V1).
 * Mandatory eligibility first, then ranked soft factors.
 * Does not invent AI verification or clinical competence scores.
 */
export function matchPractitionersToOpportunity(
  opportunity: Opportunity,
  practitioners: PractitionerProfile[],
): MatchResult[] {
  return practitioners
    .map((practitioner) => scoreMatch(opportunity, practitioner))
    .sort((a, b) => {
      if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
      return b.score - a.score;
    });
}

export function scoreMatch(
  opportunity: Opportunity,
  practitioner: PractitionerProfile,
): MatchResult {
  const blockers: string[] = [];
  const reasons: string[] = [];

  if (practitioner.verificationStatus !== "verified") {
    blockers.push("Practitioner is not verified for live clinical assignments.");
  }
  if (!practitioner.publicConsent) {
    blockers.push("Practitioner has not consented to public professional discovery.");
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
  }

  let score = 0;

  if (procedure?.source === "verified") {
    score += 40;
    reasons.push("Verified relevant procedural experience.");
  } else if (procedure) {
    score += 20;
    reasons.push("Self-reported relevant procedural experience.");
  }

  if (practitioner.yearsExperience >= opportunity.experienceYearsRequired + 3) {
    score += 15;
    reasons.push("Experience exceeds the minimum requirement.");
  } else if (practitioner.yearsExperience >= opportunity.experienceYearsRequired) {
    score += 8;
    reasons.push("Meets the minimum experience requirement.");
  }

  const day = new Date(opportunity.startAt)
    .toLocaleDateString("en-US", { weekday: "long", timeZone: "Asia/Karachi" })
    .toLowerCase() as keyof typeof practitioner.availability;
  const slots = practitioner.availability[day] ?? [];
  if (slots.length > 0) {
    score += 15;
    reasons.push(`Availability listed on ${day}.`);
  } else {
    reasons.push(`No weekly availability listed for ${day}.`);
  }

  const preferred = practitioner.preferredLocations.some((loc) =>
    opportunity.description.toLowerCase().includes(loc.toLowerCase()),
  );
  // Location preference is soft — clinic area matching happens at call site with clinic data.
  if (preferred) {
    score += 10;
    reasons.push("Preferred working locations align with opportunity context.");
  }

  if (
    practitioner.hourlyRateExpectation &&
    opportunity.compensation / Math.max(opportunity.durationHours, 1) >=
      practitioner.hourlyRateExpectation * 0.85
  ) {
    score += 10;
    reasons.push("Compensation is compatible with stated expectations.");
  } else if (practitioner.hourlyRateExpectation) {
    reasons.push("Compensation may be below stated hourly expectations.");
  }

  if (practitioner.profileCompletion >= 90) {
    score += 5;
    reasons.push("Profile is substantially complete.");
  }

  const eligible = blockers.length === 0;

  return {
    practitionerId: practitioner.id,
    score: eligible ? score : Math.min(score, 25),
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
