import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { ReportModeration } from "@/components/dashboard/report-moderation";
import { adminNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();

  return (
    <DashboardShell session={session} title="Administration" items={adminNav}>
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Review moderation</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Demonstration administrators only. Reporting a review does not hide legitimate negative feedback.
          </p>
        </div>
        <ReportModeration
          reports={(store.reviewReports || []).map((report) => ({
            id: report.id,
            reason: report.reason,
            status: report.status,
            details: report.details,
            seriousSafety: report.seriousSafety,
          }))}
        />
      </div>
    </DashboardShell>
  );
}
