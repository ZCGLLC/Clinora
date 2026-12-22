import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { BookingActions } from "@/components/dashboard/booking-actions";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { EmptyState } from "@/components/ui/empty-state";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { formatDateTime, formatPKR } from "@/lib/utils";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();

  const clinics = store.clinics.filter((c) => c.ownerUserId === session.userId);
  const clinicIds = new Set(clinics.map((c) => c.id));
  const bookings = store.bookings.filter((b) => clinicIds.has(b.clinicId));

  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Bookings</h1>
          <p className="mt-1 text-sm text-[#64748B]">Pending requests, upcoming sessions and completed bookings. Requested amounts are not collected revenue.</p>
        </div>
        {bookings.length === 0 ? (
          <EmptyState icon={Inbox} title="No booking requests" description="Incoming practitioner booking requests will appear here." />
        ) : (
          ([
            ["Pending booking requests", bookings.filter((booking) => booking.status === "requested")],
            ["Upcoming bookings", bookings.filter((booking) => booking.status === "approved")],
            ["Completed bookings", bookings.filter((booking) => booking.status === "completed")],
          ] as const).map(([title, group]) => (
            <section key={title} className="space-y-3">
              <h2 className="text-lg font-semibold text-[#102A36]">{title}</h2>
              {group.length === 0 ? <p className="text-sm text-[#64748B]">None in this demonstration list.</p> : group.map((booking) => {
                const prac = store.practitioners.find((p) => p.id === booking.practitionerId);
                const resource = store.resources.find((r) => r.id === booking.resourceId);
                return (
                  <div key={booking.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                    <p className="font-medium text-[#102A36]">{prac?.displayName}</p>
                    <p className="text-sm text-[#64748B]">
                      {resource?.name} · {booking.status} · {formatDateTime(booking.startAt)} · {formatPKR(booking.totalPrice)}
                    </p>
                    {booking.status === "requested" ? <BookingActions bookingId={booking.id} /> : null}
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
