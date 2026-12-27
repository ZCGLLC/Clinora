import Link from "next/link";
import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { EmptyState } from "@/components/ui/empty-state";
import { OpenConversationButton } from "@/components/marketplace/open-conversation-button";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { applicationDealStatus } from "@/lib/deals/application-status";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("practitioner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const practitioner = store.practitioners.find((p) => p.userId === session.userId);
  const applications = store.applications.filter((a) => a.practitionerId === practitioner?.id);
  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">My Applications</h1>
          <p className="mt-1 text-sm text-[#64748B]">Fictional demonstration records for product exploration.</p>
        </div>
        
        {applications.length === 0 ? (
          <EmptyState icon={Inbox} title="No Applications Yet" description="Apply to open opportunities to track them here." />
        ) : (
          <div className="space-y-3">
            {applications.map((a) => {
              const opp = store.opportunities.find((o) => o.id === a.opportunityId);
              const clinic = store.clinics.find((item) => item.id === opp?.clinicId);
              const deal = (store.deals || []).find((item) => item.applicationId === a.id);
              return (
                <div key={a.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                  <p className="font-medium text-[#102A36]">{opp?.title}</p>
                  <p className="text-sm text-[#64748B]">{applicationDealStatus(a, store.deals || [])}</p>
                  {opp ? <Link href={`/opportunities/${opp.id}`} className="mt-2 mr-3 inline-block text-sm text-[#087F78] hover:underline">View listing</Link> : null}
                  {deal ? <Link href={`/dashboard/practitioner/messages?conversation=${deal.conversationId}`} className="mt-2 mr-3 inline-block text-sm text-[#087F78] hover:underline">Open messages</Link> : null}
                  {deal ? <Link href={`/dashboard/practitioner/payments/${deal.id}`} className="mt-2 inline-block text-sm text-[#087F78] hover:underline">Open payment</Link> : null}
                  {!deal && clinic && practitioner ? (
                    <div className="mt-3">
                      <OpenConversationButton
                        otherUserId={clinic.ownerUserId}
                        subject={`Assignment · ${opp?.title || "Opportunity"}`}
                        contextType="opportunity"
                        contextId={`${a.opportunityId}:${practitioner.id}`}
                        messagesPath="/dashboard/practitioner/messages"
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}

      </div>
    </DashboardShell>
  );
}
