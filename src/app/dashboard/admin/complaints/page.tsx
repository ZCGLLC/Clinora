import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";
import { adminNav } from "@/components/dashboard/sidebar";
import { EmptyState } from "@/components/ui/empty-state";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("admin")) redirect("/dashboard");

  return (
    <DashboardShell session={session} title="Administration" items={adminNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Complaints</h1>
          <p className="mt-1 text-sm text-[#64748B]">Live data from the Clinora demonstration store.</p>
        </div>
        
        <EmptyState icon={Inbox} title="No complaints filed" description="Moderation complaints will be listed here when submitted." />
      </div>
    </DashboardShell>
  );
}
