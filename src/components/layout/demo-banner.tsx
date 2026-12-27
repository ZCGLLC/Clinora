import { isDemoMode } from "@/lib/config";
import { DemoControls } from "@/components/layout/demo-controls";
import { getSession } from "@/lib/auth/session";
import { activeStoreId, getDemoStore } from "@/lib/demo/store";
import { BUILD_ID } from "@/lib/build-id";

export async function DemoBanner() {
  if (!isDemoMode()) return null;
  const session = await getSession();
  const store = session ? await getDemoStore() : null;
  const demoAccount = Boolean(session && store?.users.find((user) => user.id === session.userId)?.isDemo);
  const role = demoAccount && (session?.activeDashboard === "clinic" || session?.activeDashboard === "practitioner") ? session.activeDashboard : undefined;

  return (
    <div className="demo-banner flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center">
      <span>
        {demoAccount || !session
          ? "You're exploring Clinova's interactive demo. Demo only. No real money moves and no messages leave this demo."
          : "Signed-in Clinova account. Payments in this preview are simulated. Demo only. No real money moves and no messages leave this demo."}{" "}
        Build {BUILD_ID}.
      </span>
      <DemoControls role={role} signedIn={demoAccount && (await activeStoreId()) !== "current"} />
    </div>
  );
}
