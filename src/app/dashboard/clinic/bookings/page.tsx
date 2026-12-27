import Link from "next/link";
import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { BookingActions } from "@/components/dashboard/booking-actions";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { EmptyState } from "@/components/ui/empty-state";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { formatDateTime, formatPKR } from "@/lib/utils";
import { DEAL_STATUS_LABELS, type DealRecord } from "@/lib/deals/types";
import { formatPkrFromPaisa } from "@/lib/money/settlement";

export default async function Page({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const state = (await searchParams).state || "";

  const clinics = store.clinics.filter((c) => c.ownerUserId === session.userId);
  const clinicIds = new Set(clinics.map((c) => c.id));
  const bookings = store.bookings.filter((b) => clinicIds.has(b.clinicId) && (!state || b.status === state || (state === "funded" && (b.status === "funded" || b.status === "in_progress"))));
  const assignmentDeals = (store.deals || []).filter((deal) => deal.kind === "assignment" && clinicIds.has(deal.clinicId));

  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Bookings</h1>
          <p className="mt-1 text-sm text-[#64748B]">Requests stay unconfirmed until the demonstration deposit succeeds. Requested amounts are not collected revenue.</p>
          {state ? <p className="mt-2 text-sm text-[#102A36]">Showing {state} bookings. <Link href="/dashboard/clinic/bookings" className="text-[#087F78] hover:underline">Clear filter</Link></p> : null}
        </div>
        {assignmentDeals.length > 0 ? (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[#102A36]">Visiting Assignments</h2>
            {assignmentDeals.map((deal: DealRecord) => {
              const prac = store.practitioners.find((item) => item.id === deal.practitionerId);
              return (
                <div key={deal.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                  <p className="font-medium text-[#102A36]">{prac?.displayName}</p>
                  <p className="text-sm text-[#64748B]">{DEAL_STATUS_LABELS[deal.status]} · {formatDateTime(deal.sessionStartAt)} · {deal.quote ? formatPkrFromPaisa(deal.quote.basePaisa) : "Terms pending"}</p>
                  <div className="mt-2 flex flex-wrap gap-3 text-sm">
                    <Link href={`/dashboard/clinic/payments/${deal.id}`} className="text-[#087F78] hover:underline">Open payment</Link>
                    <Link href={`/dashboard/clinic/messages?conversation=${deal.conversationId}`} className="text-[#087F78] hover:underline">Open messages</Link>
                  </div>
                </div>
              );
            })}
          </section>
        ) : null}
        {bookings.length === 0 ? (
          <EmptyState icon={Inbox} title="No Booking Requests" description="Incoming practitioner booking requests will appear here." />
        ) : (
          ([
            ["Pending Booking Requests", bookings.filter((booking) => booking.status === "requested")],
            ["Awaiting Deposit", bookings.filter((booking) => booking.status === "awaiting_deposit")],
            ["Confirmed Bookings", bookings.filter((booking) => booking.status === "funded" || booking.status === "in_progress")],
            ["Legacy approvals awaiting payment evidence", bookings.filter((booking) => booking.status === "approved")],
            ["Completed Bookings", bookings.filter((booking) => booking.status === "completed")],
          ] as const).map(([title, group]) => (
            <section key={title} className="space-y-3">
              <h2 className="text-lg font-semibold text-[#102A36]">{title}</h2>
              {group.length === 0 ? <p className="text-sm text-[#64748B]">None in this demonstration list.</p> : group.map((booking) => {
                const prac = store.practitioners.find((p) => p.id === booking.practitionerId);
                const resource = store.resources.find((r) => r.id === booking.resourceId);
                const deal = store.deals?.find((item) => item.bookingId === booking.id);
                return (
                  <div key={booking.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                    <p className="font-medium text-[#102A36]">{prac?.displayName}</p>
                    <p className="text-sm text-[#64748B]">
                      {resource?.name} · {deal ? DEAL_STATUS_LABELS[deal.status] : booking.status} · {formatDateTime(booking.startAt)} · {formatPKR(booking.totalPrice)}
                    </p>
                    {booking.status === "requested" ? <BookingActions bookingId={booking.id} /> : null}
                    <div className="mt-2 flex flex-wrap gap-3 text-sm">
                      {deal ? <Link href={`/dashboard/clinic/payments/${deal.id}`} className="text-[#087F78] hover:underline">Open payment</Link> : null}
                      {deal ? <Link href={`/dashboard/clinic/messages?conversation=${deal.conversationId}`} className="text-[#087F78] hover:underline">Open messages</Link> : null}
                    </div>
                  </div>
                );
              })}
            </section>
          ))
        )}
      </div>
    </DashboardShell>
  );
}
