import type { DemoStore } from "@/types";

/** Changes whenever this user's conversations, messages, or agreements change. */
export function messagesVersion(store: DemoStore, userId: string): string {
  const ids = new Set(store.conversations.filter((item) => item.participantIds.includes(userId)).map((item) => item.id));
  const messages = store.messages.filter((item) => ids.has(item.conversationId));
  const deals = (store.deals ?? []).filter((deal) => ids.has(deal.conversationId));
  const dealIds = new Set(deals.map((deal) => deal.id));
  const offers = (store.offers ?? []).filter((offer) => dealIds.has(offer.dealId));
  return [
    ids.size,
    messages.length,
    messages.at(-1)?.id ?? "",
    messages.reduce((sum, item) => sum + item.readBy.length, 0),
    messages.filter((item) => item.kind === "attachment").length,
    deals.map((deal) => `${deal.status}${deal.updatedAt}${deal.cancellation?.status ?? ""}`).join(","),
    offers.map((offer) => offer.status).join(","),
  ].join("|");
}
