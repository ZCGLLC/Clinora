import Link from "@/components/ui/link";
import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";
import { InvitationActions } from "@/components/dashboard/invitation-actions";
import { OpenConversationButton } from "@/components/marketplace/open-conversation-button";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { EmptyState } from "@/components/ui/empty-state";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { openInvitations } from "@/lib/dashboard/counts";

export default async function Page({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("practitioner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const practitioner = store.practitioners.find((p) => p.userId === session.userId);
  const open = (await searchParams).state === "open";
  const invitations = open ? openInvitations(store, session.userId) : store.invitations.filter((i) => i.practitionerId === practitioner?.id);
  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Invitations</h1>
          <p className="mt-1 text-sm text-[#64748B]">Clinic invitations stay free. A booking is confirmed only after the demonstration deposit.</p>
          {open ? <p className="mt-2 text-sm">Showing open invitations. <Link prefetch={false} href="/dashboard/practitioner/invitations" className="text-[#087F78] hover:underline">Clear filter</Link></p> : null}
        </div>

        {invitations.length === 0 ? (
          <EmptyState icon={Inbox} title={open ? "No Open Invitations" : "No Invitations"} description="Clinic invitations will appear here." />
        ) : (
          <div className="space-y-3">
            {invitations.map((invitation) => {
              const clinic = store.clinics.find((item) => item.id === invitation.clinicId);
              const opportunity = store.opportunities.find((item) => item.id === invitation.opportunityId);
              return (
                <div key={invitation.id} data-item-id={invitation.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                  <p className="font-medium text-[#102A36]">{opportunity?.title || "Demonstration invitation"}</p>
                  <p className="mt-1 text-sm text-[#64748B]">{invitation.message}</p>
                  <p className="text-sm text-[#64748B]">{clinic?.name} · {invitation.status}</p>
                  {opportunity ? <Link href={`/opportunities/${opportunity.id}`} className="mt-2 inline-block text-sm text-[#087F78] hover:underline">View listing</Link> : null}
                  {clinic ? (
                    <div className="mt-3">
                      <OpenConversationButton
                        otherUserId={clinic.ownerUserId}
                        subject={`Invitation · ${opportunity?.title || clinic.name}`}
                        contextType="invitation"
                        contextId={invitation.id}
                        messagesPath="/dashboard/practitioner/messages"
                      />
                    </div>
                  ) : null}
                  <InvitationActions invitationId={invitation.id} status={invitation.status} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
