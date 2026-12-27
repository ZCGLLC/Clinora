import Link from "@/components/ui/link";
import { notFound, redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { DealActions } from "@/components/dashboard/deal-actions";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { DEAL_STATUS_LABELS } from "@/lib/deals/types";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { financialSummary } from "@/lib/money/summary";
import { formatDateTime, formatEventLabel } from "@/lib/utils";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { id } = await params;
  const store = await getDemoStore();
  const deal = store.deals?.find((item) => item.id === id);
  if (!deal || (deal.practitionerUserId !== session.userId && !session.roles.includes("admin"))) notFound();
  const events = (store.dealEvents || []).filter((item) => item.dealId === deal.id);
  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold text-[#102A36]">Transaction</h1>
        <p className="text-sm text-[#64748B]" data-deal-status={deal.status}>{DEAL_STATUS_LABELS[deal.status]}</p>
        <p className="break-all text-xs text-[#64748B]">Transaction ID: <span data-deal-id>{deal.id}</span></p>
        <DealActions key={`${deal.id}:${session.userId}`} deal={deal} userId={session.userId} summary={financialSummary(deal, store.ledger, store.dealEvents)} />
        <Link className="text-sm text-[#087F78] hover:underline" href={`/dashboard/practitioner/messages?conversation=${deal.conversationId}`}>Open messages</Link>
        <Link className="ml-4 text-sm text-[#087F78] hover:underline" href="/dashboard/practitioner/bookings">Open bookings</Link>
        <a className="ml-4 text-sm text-[#087F78] hover:underline" href={`/dashboard/practitioner/payments/${deal.id}/receipt`} download>Download demo receipt</a>
        <ol data-deal-history className="space-y-2 text-sm text-[#64748B]">
          {events.map((event) => (
            <li key={event.id}>{formatDateTime(event.createdAt)} · {formatEventLabel(event.action)} · {event.reason}</li>
          ))}
        </ol>
      </div>
    </DashboardShell>
  );
}
