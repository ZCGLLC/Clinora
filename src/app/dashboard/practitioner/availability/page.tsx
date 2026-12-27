import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { WEEKDAYS } from "@/lib/demo/constants";
import { PractitionerDayForm } from "@/components/dashboard/practitioner-day-form";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("practitioner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const practitioner = store.practitioners.find((item) => item.userId === session.userId);
  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Availability Calendar</h1>
          <p className="mt-1 text-sm text-[#64748B]">Weekly demonstration availability used for matching. Travel radius: {practitioner?.travelRadiusKm ?? "—"} km.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {WEEKDAYS.map((day) => {
            const slots = practitioner?.availability[day] || [];
            return (
              <section key={day} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                <h2 className="font-semibold capitalize text-[#102A36]">{day}</h2>
                {slots.length === 0 ? (
                  <p className="mt-2 text-sm text-[#64748B]">Unavailable</p>
                ) : (
                  <ul className="mt-2 space-y-1 text-sm text-[#102A36]">
                    {slots.map((slot) => <li key={`${slot.start}-${slot.end}`}>{slot.start} – {slot.end}</li>)}
                  </ul>
                )}
                <PractitionerDayForm day={day} start={slots[0]?.start || "09:00"} end={slots[0]?.end || "17:00"} />
              </section>
            );
          })}
        </div>
      </div>
    </DashboardShell>
  );
}
