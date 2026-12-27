import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { PaymentsPanel } from "@/components/dashboard/payments-panel";
import { clinicNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const state = (await searchParams).state || "";
  const deals = (store.deals || []).filter((deal) => state !== "awaiting" || ["awaiting_deposit", "funding_pending"].includes(deal.status));
  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Payments</h1>
          <p className="mt-1 text-sm text-[#64748B]">Simulated deposits, held amounts, and available balances.</p>
          {state === "awaiting" ? <p className="mt-2 text-sm">Showing deposits still due. <Link href="/dashboard/clinic/payments" className="text-[#087F78] hover:underline">Clear filter</Link></p> : null}
        </div>
        <PaymentsPanel userId={session.userId} deals={deals} ledger={store.ledger || []} basePath="/dashboard/clinic/payments" />
      </div>
    </DashboardShell>
  );
}
