import type { ReputationDataset } from "@/lib/reputation/types";
import type { DemoStore } from "@/types";

export function reputationFromStore(store: DemoStore): ReputationDataset {
  return {
    engagements: store.engagements ?? [],
    marketplaceReviews: store.marketplaceReviews ?? [],
    reviewResponses: store.reviewResponses ?? [],
    reviewReports: store.reviewReports ?? [],
    responseSamples: store.responseSamples ?? [],
    bookingDecisions: store.bookingDecisions ?? [],
  };
}
