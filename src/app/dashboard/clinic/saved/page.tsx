import Link from "@/components/ui/link";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  const store = await getDemoStore();
  const saved = store.favorites.filter((item) => item.userId === session.userId && item.entityType === "practitioner");
  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <h1 className="text-2xl font-semibold text-[#102A36]">Saved Practitioners</h1>
      <p className="mt-1 text-sm text-[#64748B]">Demonstration saved practitioners.</p>
      <ul className="mt-4 space-y-2">
        {saved.map((item) => {
          const practitioner = store.practitioners.find((profile) => profile.id === item.entityId);
          return practitioner ? <li key={item.id}><Link className="text-[#087F78]" href={`/professionals/${practitioner.id}`}>{practitioner.displayName}</Link></li> : null;
        })}
      </ul>
      {saved.length === 0 ? <p className="mt-4 text-sm text-[#64748B]">No saved practitioners yet.</p> : null}
    </DashboardShell>
  );
}
