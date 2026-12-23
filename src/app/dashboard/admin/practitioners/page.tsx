import { redirect } from "next/navigation";
import { PractitionerReviewButtons } from "@/app/dashboard/admin/practitioners/review-buttons";
import { DashboardShell } from "@/components/dashboard/shell";
import { adminNav } from "@/components/dashboard/nav-items";
import { Badge } from "@/components/ui/badge";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function AdminPractitionersPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();

  return (
    <DashboardShell session={session} title="Administration" items={adminNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#102A36]">
            Practitioner Review
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Manual verification only. Documents are not auto-authenticated from
            images.
          </p>
        </div>
        <div className="space-y-4">
          {store.practitioners.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-[#E5EAE9] bg-white p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-[#102A36]">{p.displayName}</p>
                  <p className="text-sm text-[#64748B]">
                    {p.primarySpecialty} · {p.education}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <Badge variant="secondary">
                      {p.verificationStatus.replaceAll("_", " ")}
                    </Badge>
                    <Badge variant="outline">
                      {p.credentials.length} credential files
                    </Badge>
                  </div>
                </div>
                <PractitionerReviewButtons practitionerId={p.id} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
