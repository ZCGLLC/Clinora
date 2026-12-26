import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export const metadata = { robots: { index: false, follow: false } };

export default async function DashboardRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  return children;
}
