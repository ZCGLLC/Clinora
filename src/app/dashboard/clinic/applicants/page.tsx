import Link from "next/link";
import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { ApplicantActions } from "@/components/dashboard/applicant-actions";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { EmptyState } from "@/components/ui/empty-state";
import { OpenConversationButton } from "@/components/marketplace/open-conversation-button";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import type { DealRecord } from "@/lib/deals/types";
import type { OpportunityApplication } from "@/types";

function applicantStatus(application: OpportunityApplication, deals: DealRecord[]): string {
  if (application.status !== "accepted") return application.status;
  const deal = deals.find((item) => item.applicationId === application.id);
  if (!deal) return "selected, awaiting agreement and funding";
  if (["funded", "in_progress", "completion_requested"].includes(deal.status)) return "funded and confirmed";
  if (deal.status === "released") return "released";
  if (deal.status === "awaiting_deposit" || deal.status === "funding_pending") return "awaiting deposit";
  return "selected, awaiting agreement and funding";
}

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();

  const clinics = store.clinics.filter((c) => c.ownerUserId === session.userId);
  const oppIds = new Set(store.opportunities.filter((o) => clinics.some((c) => c.id === o.clinicId)).map((o) => o.id));
  const applications = store.applications.filter((a) => oppIds.has(a.opportunityId));

  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Applicants</h1>
          <p className="mt-1 text-sm text-[#64748B]">Review demonstration applications, shortlist professionals and send invitations.</p>
        </div>
        {applications.length === 0 ? (
          <EmptyState icon={Inbox} title="No Applicants Yet" description="Applications to your opportunities will appear here." />
        ) : (
          <div className="space-y-3">
            {applications.map((application) => {
              const prac = store.practitioners.find((p) => p.id === application.practitionerId);
              const opp = store.opportunities.find((o) => o.id === application.opportunityId);
              const deal = (store.deals || []).find((item) => item.applicationId === application.id);
              return (
                <div key={application.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                  <p className="font-medium text-[#102A36]">{prac?.displayName}</p>
                  <p className="text-sm text-[#64748B]">{opp?.title} · {applicantStatus(application, store.deals || [])}</p>
                  <p className="mt-2 text-sm text-[#64748B]">{application.coverMessage}</p>
                  {prac ? (
                    <Link href={`/professionals/${prac.id}`} className="mt-2 mr-3 inline-block text-sm text-[#087F78] hover:underline">
                      View profile
                    </Link>
                  ) : null}
                  {deal ? <Link href={`/dashboard/clinic/messages?conversation=${deal.conversationId}`} className="mt-2 mr-3 inline-block text-sm text-[#087F78] hover:underline">Open messages</Link> : null}
                  {deal ? <Link href={`/dashboard/clinic/payments/${deal.id}`} className="mt-2 inline-block text-sm text-[#087F78] hover:underline">Open payment</Link> : null}
                  {!deal && prac ? (
                    <div className="mt-3">
                      <OpenConversationButton
                        otherUserId={prac.userId}
                        subject={`Assignment · ${opp?.title || "Opportunity"}`}
                        contextType="opportunity"
                        contextId={`${application.opportunityId}:${prac.id}`}
                        messagesPath="/dashboard/clinic/messages"
                      />
                    </div>
                  ) : null}
                  <ApplicantActions
                    applicationId={application.id}
                    opportunityId={application.opportunityId}
                    practitionerId={application.practitionerId}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
