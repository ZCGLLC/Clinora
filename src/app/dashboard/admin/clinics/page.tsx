import { redirect } from "next/navigation";
import { ClinicReviewButtons } from "@/app/dashboard/admin/clinics/review-buttons";
import { DashboardShell } from "@/components/dashboard/shell";
import { adminNav } from "@/components/dashboard/nav-items";
import { Badge } from "@/components/ui/badge";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function AdminClinicsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();

  return (
    <DashboardShell session={session} title="Administration" items={adminNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#102A36]">Clinic Review</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Approve clinics before listings go live.
          </p>
        </div>
        <div className="space-y-4">
          {store.clinics.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-[#E5EAE9] bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-[#102A36]">{c.name}</p>
                  <p className="text-sm text-[#64748B]">
                    {c.area}, {c.city}
                  </p>
                  <Badge className="mt-2" variant="secondary">
                    {c.verificationStatus.replaceAll("_", " ")}
                  </Badge>
                </div>
                <ClinicReviewButtons clinicId={c.id} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
