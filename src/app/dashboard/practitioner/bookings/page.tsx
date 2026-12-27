import { redirect } from "next/navigation";
import { EngagementGroups, EngagementList } from "@/components/dashboard/engagement-list";
import { DashboardShell } from "@/components/dashboard/shell";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { engagementView, isEngagementView } from "@/lib/dashboard/counts";

export default async function Page({ searchParams }: { searchParams: Promise<{ state?: string; page?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("practitioner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const { state, page } = await searchParams;

  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Bookings</h1>
          <p className="mt-1 text-sm text-[#64748B]">A rental is confirmed only after the demonstration deposit succeeds.</p>
        </div>
        {isEngagementView(state) ? (
          <EngagementList
            store={store}
            role="practitioner"
            view={state}
            rows={engagementView(store, "practitioner", session.userId, state)}
            page={page}
            hrefFor={(next) => `/dashboard/practitioner/bookings?state=${state}&page=${next}`}
            clearHref="/dashboard/practitioner/bookings"
          />
        ) : (
          <EngagementGroups store={store} role="practitioner" userId={session.userId} />
        )}
      </div>
    </DashboardShell>
  );
}
