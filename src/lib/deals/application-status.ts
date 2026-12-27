import { DEAL_STATUS_LABELS, type DealRecord } from "@/lib/deals/types";
import type { OpportunityApplication } from "@/types";

export function applicationDealStatus(
  application: OpportunityApplication,
  deals: DealRecord[],
): string {
  if (application.status !== "accepted") return application.status.replaceAll("_", " ");
  const deal = deals.find((item) => item.applicationId === application.id);
  if (!deal) return "Selected, awaiting agreement and funding";
  if (deal.status === "awaiting_deposit" || deal.status === "funding_pending") {
    return "Awaiting deposit";
  }
  if (["funded", "in_progress", "completion_requested"].includes(deal.status)) {
    return "Funded and confirmed";
  }
  if (deal.status === "proposed") return "Selected, awaiting agreement and funding";
  return DEAL_STATUS_LABELS[deal.status];
}
