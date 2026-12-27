import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { ClinicHoursForm } from "@/components/dashboard/clinic-hours-form";
import { AvailabilityExceptionForm } from "@/components/dashboard/availability-exception-form";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const clinics = store.clinics.filter((clinic) => clinic.ownerUserId === session.userId);

  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Manage Availability</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Operating hours and resource availability for your demonstration clinics. Closed days cannot be booked.
          </p>
        </div>
        {clinics.map((clinic) => {
          const resources = store.resources.filter((resource) => resource.clinicId === clinic.id);
          return (
            <section key={clinic.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
              <h2 className="text-lg font-semibold text-[#102A36]">{clinic.name}</h2>
              <dl className="mt-4 grid gap-2 sm:grid-cols-2">
                {Object.entries(clinic.operatingHours).map(([day, hours]) => (
                  <div key={day} className="flex justify-between rounded-xl bg-[#FAFBFA] px-4 py-3 text-sm">
                    <dt className="capitalize text-[#64748B]">{day}</dt>
                    <dd className="font-medium text-[#102A36]">{hours}</dd>
                  </div>
                ))}
              </dl>
              <ClinicHoursForm clinicId={clinic.id} hours={clinic.operatingHours} />
              <AvailabilityExceptionForm clinicId={clinic.id} closures={clinic.closures || []} resources={resources.map((resource) => ({ id: resource.id, name: resource.name, blockedDates: resource.blockedDates }))} />
              <ul className="mt-4 space-y-2 text-sm text-[#64748B]">
                {resources.map((resource) => {
                  const booked = store.bookings.filter((booking) => booking.resourceId === resource.id && ["requested", "awaiting_deposit", "approved", "funded", "in_progress"].includes(booking.status));
                  return (
                    <li key={resource.id} className="rounded-xl bg-[#FAFBFA] px-3 py-2">
                      <p className="text-[#102A36]">{resource.name}</p>
                      <p>{resource.availableHours || "Follows clinic operating hours."}</p>
                      <p>{booked.length === 0 ? "No upcoming demonstration holds." : `${booked.length} upcoming demonstration hold${booked.length === 1 ? "" : "s"}.`}</p>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </DashboardShell>
  );
}
