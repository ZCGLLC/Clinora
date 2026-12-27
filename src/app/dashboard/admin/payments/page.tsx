import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { AdminDisputes } from "@/components/dashboard/admin-disputes";
import { adminNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { formatPkrFromPaisa } from "@/lib/money/settlement";
import { DEMO_MONEY_NOTICE } from "@/lib/deals/types";
import { formatDateTime, formatEventLabel } from "@/lib/utils";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const fees = (store.ledger || []).filter((item) => item.bucket === "platform_fees").reduce((sum, item) => sum + item.amountPaisa, 0);
  return (
    <DashboardShell session={session} title="Administration" items={adminNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#102A36]">Payments And Disputes</h1>
          <p className="mt-1 text-sm text-[#64748B]">{DEMO_MONEY_NOTICE}</p>
        </div>
        <p className="rounded-2xl border border-[#E5EAE9] bg-white p-4 text-sm">Earned demonstration fees: {formatPkrFromPaisa(fees)}</p>
        <AdminDisputes deals={store.deals || []} />
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[#102A36]">Fictional Dispute Records</h2>
          {(store.disputes || []).length === 0 ? <p className="text-sm text-[#64748B]">No fictional dispute records.</p> : null}
          {(store.disputes || []).map((item) => (
            <div key={item.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
              <p className="font-medium text-[#102A36]">{item.subject}</p>
              <p className="text-sm text-[#64748B]">{item.status} · demonstration record, separate from a funded deal dispute</p>
              <p className="mt-2 text-sm text-[#64748B]">{item.notes}</p>
            </div>
          ))}
        </section>
        <ul className="space-y-2 text-sm text-[#64748B]">
          {(store.dealEvents || []).slice(-12).map((event) => (
            <li key={event.id}>{formatDateTime(event.createdAt)} · {formatEventLabel(event.action)} · {event.reason}</li>
          ))}
        </ul>
      </div>
    </DashboardShell>
  );
}
