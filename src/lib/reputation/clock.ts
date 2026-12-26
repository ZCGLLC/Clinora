import { marketplaceNowMs } from "@/lib/marketplace/clock";

export function reputationNowMs(): number {
  return marketplaceNowMs();
}
