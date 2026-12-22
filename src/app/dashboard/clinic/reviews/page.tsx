import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { ReviewDashboard } from "@/components/reputation/review-dashboard";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { reputationNowMs } from "@/lib/reputation/clock";

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const clinic = store.clinics.find((item) => item.ownerUserId === session.userId);
  const { tab } = await searchParams;
  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <ReviewDashboard store={store} userId={session.userId} role="clinic" targetId={clinic?.id || ""} tab={tab || "pending"} nowMs={reputationNowMs()} />
    </DashboardShell>
  );
}
