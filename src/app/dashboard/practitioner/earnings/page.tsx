import Link from "@/components/ui/link";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { engagementView, roleDeals } from "@/lib/dashboard/counts";
import { financialSummary } from "@/lib/money/summary";
import { formatPkrFromPaisa } from "@/lib/money/settlement";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  const store = await getDemoStore();
  const summaries = roleDeals(store, "practitioner", session.userId).map((deal) => ({ deal, summary: financialSummary(deal, store.ledger, store.dealEvents) }));
  const earned = summaries.reduce((sum, { deal, summary }) => sum + (deal.recipientUserId === session.userId ? summary.releasedPaisa : 0), 0);
  const held = summaries.reduce((sum, { summary }) => sum + summary.heldPaisa, 0);
  const refunded = summaries.reduce((sum, { summary }) => sum + summary.refundedPaisa, 0);
  const fees = summaries.reduce((sum, { summary }) => sum + summary.earnedFeesPaisa, 0);
  const completedEngagements = engagementView(store, "practitioner", session.userId, "completed");
  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <h1 className="text-2xl font-semibold text-[#102A36]">Earnings Summary</h1>
      <p className="mt-1 text-sm text-[#64748B]">Demonstration figures only. These are not collected payments and they are not historical market results.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {([
          ["Settled payouts", earned, "Released to you from settled visiting work"],
          ["Held deposits", held, "Funded engagements that are not settled yet"],
          ["Refunded deposits", refunded, "Deposits returned to the payer"],
          ["Clinova fees earned", fees, "Fees earned on settled engagements"],
        ] as const).map(([label, amount, note]) => (
          <div key={label} data-stat={label} className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
            <p className="text-sm text-[#64748B]">{label}</p>
            <p className="mt-2 text-3xl font-semibold text-[#102A36]">{formatPkrFromPaisa(amount)}</p>
            <p className="mt-1 text-sm text-[#64748B]">{note}</p>
          </div>
        ))}
        <div className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
          <p className="text-sm text-[#64748B]">Completed engagements</p>
          <p className="mt-2 text-3xl font-semibold text-[#102A36]">{completedEngagements.length}</p>
          <p className="mt-1 text-sm text-[#64748B]">Includes demonstration rentals and assignments used for reviews</p>
        </div>
      </div>
      <Link href="/earnings-calculator?role=practitioner" className="mt-4 inline-block text-sm text-[#087F78]">Open earnings calculator</Link>
    </DashboardShell>
  );
}
