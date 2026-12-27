import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { MessageInbox } from "@/components/dashboard/message-inbox";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { summariesFor } from "@/lib/money/summary";
import { messagesVersion } from "@/lib/messages/version";

export default async function Page({ searchParams }: { searchParams: Promise<{ conversation?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("practitioner") && !session.roles.includes("admin")) redirect("/dashboard");
  const { conversation } = await searchParams;
  const store = await getDemoStore();
  const conversations = store.conversations.filter((item) => item.participantIds.includes(session.userId));
  const ids = new Set(conversations.map((item) => item.id));
  const deals = (store.deals || []).filter((item) => item.practitionerUserId === session.userId && ids.has(item.conversationId));
  const dealIds = new Set(deals.map((item) => item.id));
  const partyNames = Object.fromEntries(deals.map((deal) => [
    deal.id,
    {
      clinic: store.clinics.find((clinic) => clinic.id === deal.clinicId)?.name || "Clinic",
      practitioner: store.practitioners.find((practitioner) => practitioner.id === deal.practitionerId)?.displayName || "Practitioner",
    },
  ]));
  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Messages</h1>
          <p className="mt-1 text-sm text-[#64748B]">Private demonstration threads. No patient information is included. Demo only. No real money moves and no messages leave this demo.</p>
        </div>
        <MessageInbox
          key={session.userId}
          summaries={summariesFor(store, deals)}
          version={messagesVersion(store, session.userId)}
          conversations={conversations}
          messages={store.messages.filter((item) => ids.has(item.conversationId))}
          currentUserId={session.userId}
          deals={deals}
          offers={(store.offers || []).filter((item) => dealIds.has(item.dealId))}
          initialConversationId={conversation}
          paymentsBase="/dashboard/practitioner/payments"
          partyNames={partyNames}
        />
      </div>
    </DashboardShell>
  );
}
