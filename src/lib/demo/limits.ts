export const DEMO_LIMITS = {
  registeredUsers: 30,
  demoWorkspaces: 40,
  evidencePerUser: 6,
  evidenceTotalChars: 12_000_000,
  blockedDates: 120,
  messagesPerConversation: 200,
  messagesTotal: 2000,
  messageLength: 2000,
  reportsPerUser: 20,
  bookingsTotal: 400,
  bookingNotes: 500,
  fullName: 80,
  email: 120,
  phone: 30,
  password: 72,
  conversationsTotal: 400,
  dealsTotal: 400,
  offersTotal: 2000,
  offersPerDeal: 40,
  offerTerms: 1000,
  applicationsTotal: 400,
  invitationsTotal: 400,
  opportunitiesTotal: 200,
  resourcesTotal: 300,
  favoritesTotal: 400,
  reviewsTotal: 400,
  notificationsTotal: 1500,
  dealEventsTotal: 3000,
  ledgerTotal: 3000,
  paymentAttemptsTotal: 1500,
  processedActionsTotal: 1500,
  complaintsTotal: 200,
} as const;

export function keepNewest<T>(items: T[] | undefined, max: number): T[] {
  const list = items ?? [];
  return list.length > max ? list.slice(list.length - max) : list;
}

export function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}
