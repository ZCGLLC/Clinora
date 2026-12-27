import type { DemoStore } from "@/types";
import { isOpportunityPubliclyOpen } from "@/lib/opportunities/lifecycle";

export function clinicOverviewCounts(store: DemoStore, ownerUserId: string) {
  const clinics = store.clinics.filter((clinic) => clinic.ownerUserId === ownerUserId);
  const clinicIds = new Set(clinics.map((clinic) => clinic.id));
  const deals = (store.deals ?? []).filter((deal) => clinicIds.has(deal.clinicId));
  const openPostings = store.opportunities.filter(
    (opportunity) => clinicIds.has(opportunity.clinicId) && isOpportunityPubliclyOpen(opportunity, store.applications),
  ).length;
  const awaitingDeposit = deals.filter((deal) => ["awaiting_deposit", "funding_pending"].includes(deal.status)).length;
  const upcomingRentals = deals.filter(
    (deal) => deal.kind === "rental" && ["funded", "in_progress"].includes(deal.status),
  ).length;
  const upcomingAssignments = deals.filter(
    (deal) => deal.kind === "assignment" && ["funded", "in_progress"].includes(deal.status),
  ).length;
  return { openPostings, awaitingDeposit, upcomingRentals, upcomingAssignments };
}

export function practitionerOverviewCounts(store: DemoStore, userId: string) {
  const deals = (store.deals ?? []).filter((deal) => deal.practitionerUserId === userId);
  return {
    awaitingDeposit: deals.filter((deal) => ["awaiting_deposit", "funding_pending"].includes(deal.status)).length,
    confirmed: deals.filter((deal) => ["funded", "in_progress"].includes(deal.status)).length,
  };
}
