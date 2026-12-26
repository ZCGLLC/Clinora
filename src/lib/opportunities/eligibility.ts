import { scoreMatch } from "@/lib/matching/engine";
import { opportunityApplicationBlock } from "@/lib/opportunities/lifecycle";
import type { Clinic, Opportunity, OpportunityApplication, PractitionerProfile } from "@/types";

export function applicationEligibility(input: {
  opportunity: Opportunity;
  practitioner: PractitionerProfile;
  clinic?: Clinic;
  applications: OpportunityApplication[];
  actorUserId: string;
}): { eligible: boolean; reasons: string[]; existingApplicationId?: string } {
  const existing = input.applications.find(
    (item) => item.opportunityId === input.opportunity.id && item.practitionerId === input.practitioner.id,
  );
  if (input.clinic?.ownerUserId === input.actorUserId) {
    return { eligible: false, reasons: ["Clinic owners cannot apply to their own listings."] };
  }
  const match = scoreMatch(input.opportunity, input.practitioner, { clinic: input.clinic });
  const block = opportunityApplicationBlock(input.opportunity, input.applications, input.practitioner.id);
  const reasons = [...match.blockers];
  if (block && !existing) reasons.push(block);
  return {
    eligible: match.eligible && !block,
    reasons,
    existingApplicationId: existing?.id,
  };
}
