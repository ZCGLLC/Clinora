import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { MessageInbox } from "@/components/dashboard/message-inbox";
import { clinicNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const conversations = store.conversations.filter((item) => item.participantIds.includes(session.userId));
  const ids = new Set(conversations.map((item) => item.id));
  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Messages</h1>
          <p className="mt-1 text-sm text-[#64748B]">Simulated conversations for the demonstration clinic. No patient information is included.</p>
        </div>
        <MessageInbox conversations={conversations} messages={store.messages.filter((item) => ids.has(item.conversationId))} currentUserId={session.userId} />
      </div>
    </DashboardShell>
  );
}
