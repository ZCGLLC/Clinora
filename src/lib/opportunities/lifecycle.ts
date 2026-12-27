import { marketplaceNow } from "@/lib/marketplace/clock";
import type { Opportunity, OpportunityApplication, OpportunityStatus } from "@/types";

export type EffectiveOpportunityStatus =
  | "draft"
  | "published"
  | "open"
  | "deadline_passed"
  | "reserved"
  | "filled"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "expired"
  | "archived";

export const OPPORTUNITY_STATUS_LABELS: Record<EffectiveOpportunityStatus, string> = {
  draft: "Draft",
  published: "Published",
  open: "Open",
  deadline_passed: "Application deadline passed",
  reserved: "Reserved, awaiting deposit",
  filled: "Filled",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
  expired: "Expired",
  archived: "Archived",
};

export function effectiveOpportunityStatus(
  opportunity: Opportunity,
  applications: OpportunityApplication[] = [],
  now = marketplaceNow(),
): EffectiveOpportunityStatus {
  void applications;
  const stored = opportunity.status;
  if (stored === "cancelled") return "cancelled";
  if (stored === "moderated") return "archived";
  if (stored === "draft") return "draft";
  if (stored === "closed") return "archived";

  const time = now.getTime();
  const start = new Date(opportunity.startAt).getTime();
  const end = new Date(opportunity.endAt).getTime();
  const deadline = new Date(opportunity.applicationDeadline).getTime();
  const filled = stored === "filled";
  const reserved = stored === "reserved";

  if (Number.isNaN(start) || Number.isNaN(end) || Number.isNaN(deadline)) return "expired";

  if (reserved) {
    if (time >= start) return "expired";
    return "reserved";
  }
  if (filled) {
    if (time >= end) return "completed";
    if (time >= start) return "in_progress";
    return "filled";
  }
  if (time >= end || time >= start) return "expired";
  if (time >= deadline) return "deadline_passed";
  if (stored === "open") return "open";
  return "published";
}

export function isOpportunityPubliclyOpen(
  opportunity: Opportunity,
  applications: OpportunityApplication[] = [],
  now = marketplaceNow(),
): boolean {
  return effectiveOpportunityStatus(opportunity, applications, now) === "open";
}

export function opportunityApplicationBlock(
  opportunity: Opportunity,
  applications: OpportunityApplication[],
  practitionerId: string | undefined,
  now = marketplaceNow(),
): string | null {
  const status = effectiveOpportunityStatus(opportunity, applications, now);
  if (status === "cancelled") return "This assignment has been cancelled.";
  if (status === "completed") return "This assignment has already been completed.";
  if (status === "reserved") return "This assignment is reserved while the selected practitioner completes the demonstration deposit.";
  if (status === "filled" || status === "in_progress") return "This assignment is already filled.";
  if (status === "expired") return "This assignment has already started or ended.";
  if (status === "deadline_passed") return "The application deadline has passed.";
  if (status === "draft" || status === "archived" || status === "published") {
    return "This opportunity is not open for applications.";
  }
  if (
    practitionerId &&
    applications.some((item) => item.opportunityId === opportunity.id && item.practitionerId === practitionerId)
  ) {
    return "You already applied to this opportunity.";
  }
  return null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function shiftIso(value: string, days: number): string {
  return new Date(new Date(value).getTime() + days * DAY_MS).toISOString();
}

/**
 * Keeps fictional open demonstration listings in the future without changing
 * owner-entered dates or completed history. Each stale demo listing moves
 * forward by whole days until its assignment starts after the reference time.
 */
export function refreshDemoOpportunityDates(
  opportunities: Opportunity[],
  now = marketplaceNow(),
): boolean {
  let changed = false;
  const earliestStart = now.getTime() + DAY_MS;
  for (const opportunity of opportunities) {
    if (!opportunity.isDemo || opportunity.status !== "open") continue;
    const start = new Date(opportunity.startAt).getTime();
    if (!Number.isFinite(start) || start >= earliestStart) continue;
    const days = Math.ceil((earliestStart - start) / DAY_MS);
    opportunity.startAt = shiftIso(opportunity.startAt, days);
    opportunity.endAt = shiftIso(opportunity.endAt, days);
    opportunity.applicationDeadline = shiftIso(opportunity.applicationDeadline, days);
    opportunity.updatedAt = now.toISOString();
    changed = true;
  }
  return changed;
}

export function storedStatusForEffective(status: EffectiveOpportunityStatus): OpportunityStatus {
  if (status === "cancelled") return "cancelled";
  if (status === "reserved") return "reserved";
  if (status === "filled" || status === "in_progress" || status === "completed") return "filled";
  if (status === "draft") return "draft";
  if (status === "archived" || status === "expired" || status === "deadline_passed") return "closed";
  return "open";
}
