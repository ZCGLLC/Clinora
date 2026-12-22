import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getSession } from "@/lib/auth/session";

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  const dashboardHref =
    session?.activeDashboard === "admin"
      ? "/dashboard/admin"
      : session?.activeDashboard === "clinic"
        ? "/dashboard/clinic"
        : "/dashboard/practitioner";

  return (
    <>
      <SiteHeader signedIn={Boolean(session)} dashboardHref={dashboardHref} />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
