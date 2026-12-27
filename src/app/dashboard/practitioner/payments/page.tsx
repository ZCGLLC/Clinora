import Link from "@/components/ui/link";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { PaymentsPanel } from "@/components/dashboard/payments-panel";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { depositsDue, roleDeals } from "@/lib/dashboard/counts";
import { summariesFor } from "@/lib/money/summary";

export default async function Page({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("practitioner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const state = (await searchParams).state || "";
  const deals = roleDeals(store, "practitioner", session.userId);
  const visible = state === "awaiting" ? depositsDue(store, "practitioner", session.userId) : deals;
  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Payments</h1>
          <p className="mt-1 text-sm text-[#64748B]">Simulated deposits, held amounts, and available balances.</p>
          {state === "awaiting" ? <p className="mt-2 text-sm">Showing deposits still due. <Link href="/dashboard/practitioner/payments" className="text-[#087F78] hover:underline">Clear filter</Link></p> : null}
        </div>
        <PaymentsPanel userId={session.userId} deals={deals} visible={visible} summaries={summariesFor(store, deals)} emptyLabel={state === "awaiting" ? "No deposits due." : undefined} ledger={(store.ledger || []).filter((entry) => entry.userId === session.userId)} basePath="/dashboard/practitioner/payments" />
      </div>
    </DashboardShell>
  );
}
