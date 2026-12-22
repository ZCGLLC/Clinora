import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  const store = await getDemoStore();
  const saved = store.favorites.filter((item) => item.userId === session.userId && item.entityType === "clinic");
  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <h1 className="text-2xl font-semibold text-[#102A36]">Saved clinics</h1>
      <p className="mt-1 text-sm text-[#64748B]">Demonstration saved clinics.</p>
      <ul className="mt-4 space-y-2">
        {saved.map((item) => {
          const clinic = store.clinics.find((clinicItem) => clinicItem.id === item.entityId);
          return clinic ? <li key={item.id}><Link className="text-[#087F78]" href={`/clinics/${clinic.slug}`}>{clinic.name}</Link></li> : null;
        })}
      </ul>
      {saved.length === 0 ? <p className="mt-4 text-sm text-[#64748B]">No saved clinics yet.</p> : null}
    </DashboardShell>
  );
}
