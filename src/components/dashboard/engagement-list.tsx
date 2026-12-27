import Link from "@/components/ui/link";
import { Inbox } from "lucide-react";
import { BookingActions } from "@/components/dashboard/booking-actions";
import { EmptyState } from "@/components/ui/empty-state";
import { ENGAGEMENT_VIEWS, engagementView, paginate, type DashboardRole, type Engagement, type EngagementView } from "@/lib/dashboard/counts";
import { financialSummary, type FinancialSummary } from "@/lib/money/summary";
import { formatPkrFromPaisa } from "@/lib/money/settlement";
import { formatDateTime, formatPKR } from "@/lib/utils";
import type { DemoStore } from "@/types";

export function moneyLine(summary: FinancialSummary): string {
  if (summary.settled) {
    return `Returned ${formatPkrFromPaisa(summary.refundedPaisa)} · Paid out ${formatPkrFromPaisa(summary.releasedPaisa)} · Fees earned ${formatPkrFromPaisa(summary.earnedFeesPaisa)}`;
  }
  if (summary.funded) return `Held ${formatPkrFromPaisa(summary.heldPaisa)}`;
  if (summary.projected) return `Agreed base ${formatPkrFromPaisa(summary.projected.basePaisa)}`;
  return "Terms pending";
}

export function EngagementCard({ store, role, row }: { store: DemoStore; role: DashboardRole; row: Engagement }) {
  const base = `/dashboard/${role}`;
  const clinic = store.clinics.find((item) => item.id === row.clinicId);
  const practitioner = store.practitioners.find((item) => item.id === row.practitionerId);
  const resource = store.resources.find((item) => item.id === row.resourceId);
  const kind = row.kind === "rental" ? "Space rental" : "Visiting assignment";
  const money = row.deal
    ? moneyLine(financialSummary(row.deal, store.ledger, store.dealEvents))
    : row.booking
      ? `${formatPKR(row.booking.totalPrice)} listed, no payment record`
      : "No payment record";
  return (
    <div data-engagement-id={row.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
      <p className="font-medium text-[#102A36]">{role === "clinic" ? practitioner?.displayName || "Practitioner" : clinic?.name || "Clinic"}</p>
      <p className="text-sm text-[#64748B]">
        {[kind, resource?.name || row.title, row.statusLabel, formatDateTime(row.startAt)].filter(Boolean).join(" · ")}
      </p>
      <p className="text-sm text-[#64748B]">{money}</p>
      {role === "clinic" && row.booking?.status === "requested" && row.state === "requested" ? <BookingActions bookingId={row.booking.id} /> : null}
      {row.deal ? (
        <div className="mt-2 flex flex-wrap gap-3 text-sm">
          <Link prefetch={false} href={`${base}/payments/${row.deal.id}`} className="text-[#087F78] hover:underline">Open payment</Link>
          <Link prefetch={false} href={`${base}/messages?conversation=${row.deal.conversationId}`} className="text-[#087F78] hover:underline">Open messages</Link>
        </div>
      ) : null}
    </div>
  );
}

export function EngagementList({
  store,
  role,
  view,
  rows,
  page,
  hrefFor,
  clearHref,
}: {
  store: DemoStore;
  role: DashboardRole;
  view: EngagementView;
  rows: Engagement[];
  page?: string;
  hrefFor: (page: number) => string;
  clearHref: string;
}) {
  const meta = ENGAGEMENT_VIEWS[view];
  const paged = paginate(rows, page);
  return (
    <section className="space-y-3" data-engagement-view={view}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-[#102A36]">{meta.title} ({paged.total})</h2>
        <Link prefetch={false} href={clearHref} className="text-sm text-[#087F78] hover:underline">Clear filter</Link>
      </div>
      {paged.total === 0 ? (
        <EmptyState icon={Inbox} title={meta.empty} description="Matching engagements will appear here." />
      ) : (
        paged.items.map((row) => <EngagementCard key={row.id} store={store} role={role} row={row} />)
      )}
      {paged.pages > 1 ? (
        <nav aria-label="Pages" className="flex flex-wrap items-center gap-3 text-sm text-[#64748B]">
          {paged.page > 1 ? <Link prefetch={false} href={hrefFor(paged.page - 1)} className="text-[#087F78] hover:underline">Previous</Link> : null}
          <span>Page {paged.page} of {paged.pages}</span>
          {paged.page < paged.pages ? <Link prefetch={false} href={hrefFor(paged.page + 1)} className="text-[#087F78] hover:underline">Next</Link> : null}
        </nav>
      ) : null}
    </section>
  );
}

export function EngagementGroups({ store, role, userId }: { store: DemoStore; role: DashboardRole; userId: string }) {
  const views: EngagementView[] = ["requested", "awaiting", "confirmed", "disputed", "legacy", "completed", "cancelled"];
  const base = `/dashboard/${role}/bookings`;
  return (
    <>
      {views.map((view) => {
        const rows = engagementView(store, role, userId, view);
        if (rows.length === 0 && (view === "disputed" || view === "legacy")) return null;
        return (
          <section key={view} className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold text-[#102A36]">{ENGAGEMENT_VIEWS[view].title} ({rows.length})</h2>
              {rows.length > 5 ? <Link prefetch={false} href={`${base}?state=${view}`} className="text-sm text-[#087F78] hover:underline">View all</Link> : null}
            </div>
            {rows.length === 0 ? <p className="text-sm text-[#64748B]">{ENGAGEMENT_VIEWS[view].empty}.</p> : rows.slice(0, 5).map((row) => <EngagementCard key={row.id} store={store} role={role} row={row} />)}
          </section>
        );
      })}
    </>
  );
}
