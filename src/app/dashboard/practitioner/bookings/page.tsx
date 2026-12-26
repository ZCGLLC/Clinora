import Link from "next/link";
import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { EmptyState } from "@/components/ui/empty-state";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { formatDateTime, formatPKR } from "@/lib/utils";
import { DEAL_STATUS_LABELS } from "@/lib/deals/types";
import type { Booking } from "@/types";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("practitioner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const practitioner = store.practitioners.find((item) => item.userId === session.userId);
  const bookings = store.bookings.filter((item) => item.practitionerId === practitioner?.id);
  const engagements = (store.engagements || []).filter((item) => item.practitionerId === practitioner?.id);

  function bookingCard(booking: Booking) {
    const clinic = store.clinics.find((item) => item.id === booking.clinicId);
    const deal = store.deals?.find((item) => item.bookingId === booking.id);
    return (
      <div key={booking.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
        <p className="font-medium text-[#102A36]">{clinic?.name}</p>
        <p className="text-sm text-[#64748B]">{deal ? DEAL_STATUS_LABELS[deal.status] : booking.status} · {formatDateTime(booking.startAt)} · {formatPKR(booking.totalPrice)}</p>
        {deal ? (
          <div className="mt-2 flex flex-wrap gap-3 text-sm">
            <Link href={`/dashboard/practitioner/payments/${deal.id}`} className="text-[#087F78] hover:underline">Open payment</Link>
            <Link href={`/dashboard/practitioner/messages?conversation=${deal.conversationId}`} className="text-[#087F78] hover:underline">Open messages</Link>
          </div>
        ) : null}
      </div>
    );
  }

  const upcoming = bookings.filter((item) => ["requested", "awaiting_deposit", "approved", "funded", "in_progress"].includes(item.status));
  const completed = bookings.filter((item) => item.status === "completed");

  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Bookings</h1>
          <p className="mt-1 text-sm text-[#64748B]">A rental is confirmed only after the demonstration deposit succeeds.</p>
        </div>
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[#102A36]">Upcoming Bookings</h2>
          {upcoming.length === 0 ? <EmptyState icon={Inbox} title="No Upcoming Bookings" description="Requested and confirmed sessions will appear here." /> : upcoming.map(bookingCard)}
        </section>
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[#102A36]">Completed Bookings</h2>
          {completed.length === 0 && engagements.filter((item) => item.status === "completed").length === 0 ? (
            <p className="text-sm text-[#64748B]">No completed demonstration bookings yet.</p>
          ) : (
            <>
              {completed.map(bookingCard)}
              {engagements.filter((item) => item.status === "completed").map((item) => {
                const clinic = store.clinics.find((clinicItem) => clinicItem.id === item.clinicId);
                return (
                  <div key={item.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                    <p className="font-medium text-[#102A36]">{clinic?.name}</p>
                    <p className="text-sm text-[#64748B]">{item.label} · completed · {formatDateTime(item.completedAt || item.scheduledAt)}</p>
                  </div>
                );
              })}
            </>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
