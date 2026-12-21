import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export default async function DashboardIndexPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.activeDashboard === "admin") redirect("/dashboard/admin");
  if (session.activeDashboard === "clinic") redirect("/dashboard/clinic");
  redirect("/dashboard/practitioner");
}
