import type { Booking, DemoStore } from "@/types";
import { DEAL_STATUS_LABELS, type DealKind, type DealRecord } from "@/lib/deals/types";
import { isOpportunityPubliclyOpen } from "@/lib/opportunities/lifecycle";
import { dateKeyInKarachi, weeklyOfferedHours } from "@/lib/demo/hours";
import { marketplaceNow } from "@/lib/marketplace/clock";
import { financialSummary } from "@/lib/money/summary";

export type DashboardRole = "clinic" | "practitioner";

export type EngagementState =
  | "requested"
  | "awaiting"
  | "confirmed"
  | "legacy"
  | "completed"
  | "cancelled"
  | "disputed"
  | "other";

export type Engagement = {
  id: string;
  kind: DealKind;
  state: EngagementState;
  statusLabel: string;
  clinicId: string;
  practitionerId: string;
  resourceId?: string;
  startAt: string;
  endAt: string;
  title?: string;
  deal?: DealRecord;
  booking?: Booking;
};

export const ENGAGEMENT_VIEWS = {
  requested: { title: "Pending Requests", empty: "No Pending Requests" },
  awaiting: { title: "Awaiting Deposit", empty: "No Deposits Due" },
  confirmed: { title: "Confirmed Bookings", empty: "No Confirmed Bookings" },
  funded: { title: "Confirmed Bookings", empty: "No Confirmed Bookings" },
  "upcoming-rentals": { title: "Upcoming Rentals", empty: "No Upcoming Rentals" },
  "upcoming-assignments": { title: "Upcoming Assignments", empty: "No Upcoming Assignments" },
  "booked-hours": { title: "Booked Chair Hours", empty: "No Booked Chair Hours" },
  legacy: { title: "Legacy Approvals Awaiting Payment Evidence", empty: "No Legacy Approvals" },
  completed: { title: "Completed Engagements", empty: "No Completed Engagements" },
  cancelled: { title: "Cancelled Engagements", empty: "No Cancelled Engagements" },
  disputed: { title: "Disputed Engagements", empty: "No Disputed Engagements" },
} as const;

export type EngagementView = keyof typeof ENGAGEMENT_VIEWS;

export function isEngagementView(value: string | undefined): value is EngagementView {
  return Boolean(value && Object.prototype.hasOwnProperty.call(ENGAGEMENT_VIEWS, value));
}

function dealState(store: DemoStore, deal: DealRecord): EngagementState {
  switch (deal.status) {
    case "proposed":
    case "agreed":
      return "requested";
    case "awaiting_deposit":
    case "funding_pending":
      return "awaiting";
    case "funded":
    case "in_progress":
    case "completion_requested":
      return financialSummary(deal, store.ledger, store.dealEvents).heldPaisa > 0 ? "confirmed" : "legacy";
    case "disputed":
      return "disputed";
    case "released":
    case "partially_settled":
      return "completed";
    default:
      return "cancelled";
  }
}

function bookingState(booking: Booking): EngagementState {
  switch (booking.status) {
    case "requested":
      return "requested";
    case "awaiting_deposit":
      return "awaiting";
    case "approved":
    case "funded":
    case "in_progress":
      return "legacy";
    case "completed":
      return "completed";
    case "cancelled":
    case "declined":
      return "cancelled";
    default:
      return "other";
  }
}

export function ownsDeal(deal: DealRecord, role: DashboardRole, userId: string): boolean {
  return role === "clinic" ? deal.clinicOwnerUserId === userId : deal.practitionerUserId === userId;
}

export function roleDeals(store: DemoStore, role: DashboardRole, userId: string): DealRecord[] {
  return (store.deals ?? []).filter((deal) => ownsDeal(deal, role, userId));
}

/** One row per engagement for the signed-in role. */
export function engagementsFor(store: DemoStore, role: DashboardRole, userId: string): Engagement[] {
  const clinicIds = new Set(store.clinics.filter((clinic) => clinic.ownerUserId === userId).map((clinic) => clinic.id));
  const practitionerId = store.practitioners.find((item) => item.userId === userId)?.id;
  const mine = (item: { clinicId: string; practitionerId: string }) =>
    role === "clinic" ? clinicIds.has(item.clinicId) : Boolean(practitionerId) && item.practitionerId === practitionerId;
  const rows = new Map<string, Engagement>();
  const deals = roleDeals(store, role, userId);
  const linkedBookings = new Set(deals.map((deal) => deal.bookingId).filter(Boolean));
  const linkedHistory = new Set(deals.map((deal) => `eng-${deal.id}`));

  for (const deal of deals) {
    const booking = store.bookings.find((item) => item.id === deal.bookingId);
    const opportunity = store.opportunities.find((item) => item.id === deal.opportunityId);
    rows.set(deal.id, {
      id: deal.id,
      kind: deal.kind,
      state: dealState(store, deal),
      statusLabel: DEAL_STATUS_LABELS[deal.status],
      clinicId: deal.clinicId,
      practitionerId: deal.practitionerId,
      resourceId: deal.resourceId,
      startAt: deal.sessionStartAt,
      endAt: deal.sessionEndAt,
      title: opportunity?.title,
      deal,
      booking,
    });
  }
  for (const booking of store.bookings) {
    if (!mine(booking) || linkedBookings.has(booking.id)) continue;
    const state = bookingState(booking);
    rows.set(booking.id, {
      id: booking.id,
      kind: "rental",
      state,
      statusLabel: state === "legacy" ? "Approved, no payment evidence" : booking.status.replaceAll("_", " "),
      clinicId: booking.clinicId,
      practitionerId: booking.practitionerId,
      resourceId: booking.resourceId,
      startAt: booking.startAt,
      endAt: booking.endAt,
      booking,
    });
  }
  for (const item of store.engagements ?? []) {
    if (!mine(item) || linkedHistory.has(item.id) || item.status !== "completed") continue;
    rows.set(item.id, {
      id: item.id,
      kind: item.kind === "visiting_assignment" || item.kind === "professional_engagement" ? "assignment" : "rental",
      state: "completed",
      statusLabel: "Completed",
      clinicId: item.clinicId,
      practitionerId: item.practitionerId,
      startAt: item.scheduledAt,
      endAt: item.scheduledAt,
      title: item.label,
    });
  }
  return [...rows.values()];
}

/** Seven Karachi calendar days starting today. */
export function utilizationWindow(now = marketplaceNow()) {
  const start = new Date(`${dateKeyInKarachi(now)}T00:00:00+05:00`);
  return { start, end: new Date(start.getTime() + 7 * 86400000) };
}

export function engagementView(
  store: DemoStore,
  role: DashboardRole,
  userId: string,
  view: EngagementView,
  now = marketplaceNow(),
): Engagement[] {
  const rows = engagementsFor(store, role, userId);
  const upcoming = (row: Engagement) => row.state === "confirmed" && new Date(row.endAt).getTime() > now.getTime();
  const window = utilizationWindow(now);
  const selected = rows.filter((row) => {
    switch (view) {
      case "funded":
      case "confirmed":
        return row.state === "confirmed";
      case "upcoming-rentals":
        return row.kind === "rental" && upcoming(row);
      case "upcoming-assignments":
        return row.kind === "assignment" && upcoming(row);
      case "booked-hours": {
        const start = new Date(row.startAt).getTime();
        return row.kind === "rental" && row.state === "confirmed" && start >= window.start.getTime() && start < window.end.getTime();
      }
      default:
        return row.state === view;
    }
  });
  const direction = view === "completed" || view === "cancelled" ? -1 : 1;
  return selected.sort((a, b) => direction * (new Date(a.startAt).getTime() - new Date(b.startAt).getTime()) || a.id.localeCompare(b.id));
}

export function utilizationPercent(booked: number, available: number): number | null {
  if (!(available > 0)) return null;
  return Math.round((booked / available) * 100);
}

export function chairUtilization(store: DemoStore, ownerUserId: string, now = marketplaceNow()) {
  const clinics = store.clinics.filter((clinic) => clinic.ownerUserId === ownerUserId);
  const available = clinics.reduce(
    (sum, clinic) => sum + weeklyOfferedHours(clinic, store.resources.filter((resource) => resource.clinicId === clinic.id), now),
    0,
  );
  const rows = engagementView(store, "clinic", ownerUserId, "booked-hours", now);
  const booked = rows.reduce((sum, row) => sum + (new Date(row.endAt).getTime() - new Date(row.startAt).getTime()) / 3600000, 0);
  return { available, booked, percent: utilizationPercent(booked, available), rows };
}

export function openPostings(store: DemoStore, ownerUserId: string, now = marketplaceNow()) {
  const clinicIds = new Set(store.clinics.filter((clinic) => clinic.ownerUserId === ownerUserId).map((clinic) => clinic.id));
  return store.opportunities.filter((item) => clinicIds.has(item.clinicId) && isOpportunityPubliclyOpen(item, store.applications, now));
}

export function depositsDue(store: DemoStore, role: DashboardRole, userId: string): DealRecord[] {
  return roleDeals(store, role, userId).filter((deal) => ["awaiting_deposit", "funding_pending"].includes(deal.status));
}

export function pendingReviews(store: DemoStore, role: DashboardRole, userId: string, nowMs = marketplaceNow().getTime()) {
  return (store.engagements ?? []).filter((engagement) => {
    if (engagement.status !== "completed" || !engagement.completedAt) return false;
    const mine = role === "clinic" ? engagement.clinicOwnerUserId === userId : engagement.practitionerUserId === userId;
    if (!mine) return false;
    const already = (store.marketplaceReviews ?? []).some((review) => review.engagementId === engagement.id && review.reviewerUserId === userId);
    const ends = new Date(engagement.completedAt).getTime() + 14 * 86400000;
    return !already && nowMs <= ends;
  });
}

export function pendingApplications(store: DemoStore, userId: string) {
  const practitioner = store.practitioners.find((item) => item.userId === userId);
  return store.applications.filter((item) => item.practitionerId === practitioner?.id && (item.status === "submitted" || item.status === "shortlisted"));
}

export function openInvitations(store: DemoStore, userId: string) {
  const practitioner = store.practitioners.find((item) => item.userId === userId);
  return store.invitations.filter((item) => item.practitionerId === practitioner?.id && item.status === "sent");
}

export function unreadNotifications(store: DemoStore, userId: string) {
  return store.notifications.filter((item) => item.userId === userId && !item.read);
}

export function savedClinics(store: DemoStore, userId: string) {
  return store.favorites.filter(
    (item) => item.userId === userId && item.entityType === "clinic" && store.clinics.some((clinic) => clinic.id === item.entityId),
  );
}

export const PAGE_SIZE = 10;

export function paginate<T>(items: T[], pageParam: string | undefined, size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const requested = Number.parseInt(pageParam || "1", 10);
  const page = Math.min(pages, Math.max(1, Number.isFinite(requested) ? requested : 1));
  return { items: items.slice((page - 1) * size, page * size), page, pages, total: items.length };
}
