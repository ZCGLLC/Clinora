import { redirect } from "next/navigation";
import { getSession, sessionWorkspace } from "@/lib/auth/session";
import { demoWorkspaceExists, isDemoWorkspaceId } from "@/lib/demo/store";

export const metadata = { robots: { index: false, follow: false } };

export default async function DashboardRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    const recorded = await sessionWorkspace();
    if (recorded && isDemoWorkspaceId(recorded)) {
      redirect((await demoWorkspaceExists(recorded)) ? "/demo/restore" : "/login?expired=demo");
    }
    redirect(recorded ? "/login?expired=session" : "/login");
  }
  return children;
}
