import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { practitionerNav } from "@/components/dashboard/sidebar";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("practitioner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();

  const practitioner = store.practitioners.find((p) => p.userId === session.userId);
  const bookings = store.bookings.filter((b) => b.practitionerId === practitioner?.id);
  const applications = store.applications.filter((a) => a.practitionerId === practitioner?.id);
  const invitations = store.invitations.filter((i) => i.practitionerId === practitioner?.id && i.status === "sent");
  const notifications = store.notifications.filter((n) => n.userId === session.userId && !n.read);

  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Overview</h1>
          <p className="mt-1 text-sm text-[#64748B]">Live data from the Clinora demonstration store.</p>
        </div>
        
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Upcoming bookings", bookings.filter((b) => b.status === "approved").length],
            ["Pending applications", applications.filter((a) => a.status === "submitted").length],
            ["New invitations", invitations.length],
            ["Unread notifications", notifications.length],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
              <p className="text-sm text-[#64748B]">{String(label)}</p>
              <p className="mt-2 text-3xl font-semibold text-[#102A36]">{Number(value)}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
            <h2 className="font-semibold text-[#102A36]">Verification progress</h2>
            <p className="mt-2 text-sm text-[#64748B]">Status: {practitioner?.verificationStatus?.replaceAll("_", " ") || "Not started"}</p>
            <p className="mt-1 text-sm text-[#64748B]">Profile completion: {practitioner?.profileCompletion ?? 0}%</p>
          </div>
          <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
            <h2 className="font-semibold text-[#102A36]">Recommended opportunities</h2>
            <ul className="mt-3 space-y-2 text-sm text-[#64748B]">
              {store.opportunities.filter((o) => o.status === "open").slice(0, 3).map((o) => (
                <li key={o.id}>{o.title}</li>
              ))}
            </ul>
          </div>
        </div>

      </div>
    </DashboardShell>
  );
}
