import { isDemoMode } from "@/lib/config";
import { DemoControls } from "@/components/layout/demo-controls";
import { getSession } from "@/lib/auth/session";
import { BUILD_ID } from "@/lib/build-id";

export async function DemoBanner() {
  if (!isDemoMode()) return null;
  const session = await getSession();
  const role = session?.activeDashboard === "clinic" || session?.activeDashboard === "practitioner" ? session.activeDashboard : undefined;

  return (
    <div className="demo-banner flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center">
      <span>
        You&apos;re exploring Clinova&apos;s interactive demo. Demo only. No real money moves and no messages leave this demo. Build {BUILD_ID}.
      </span>
      <DemoControls role={role} signedIn={Boolean(session)} />
    </div>
  );
}
