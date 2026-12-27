import { redirect } from "next/navigation";
import { PractitionerReviewButtons } from "@/app/dashboard/admin/practitioners/review-buttons";
import { DashboardShell } from "@/components/dashboard/shell";
import { adminNav } from "@/components/dashboard/nav-items";
import { Badge } from "@/components/ui/badge";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const queue = store.practitioners.filter((p) => p.credentials.length > 0);

  return (
    <DashboardShell session={session} title="Administration" items={adminNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Credential Review</h1>
          <p className="mt-1 text-sm text-[#64748B]">Demonstration review of submitted qualifications. Private files open only for the reviewer.</p>
        </div>
        <div className="space-y-4">
          {queue.slice(0, 12).map((practitioner) => (
            <div key={practitioner.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-[#102A36]">{practitioner.displayName}</p>
                  <p className="text-sm text-[#64748B]">{practitioner.education} · {practitioner.institution}</p>
                  <p className="mt-1 text-sm text-[#64748B]">Submitted {practitioner.createdAt.slice(0, 10)}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge variant="secondary">{practitioner.verificationStatus.replaceAll("_", " ")}</Badge>
                    <Badge variant="outline">Employment: {practitioner.verificationChecks?.employment.replaceAll("_", " ") || "pending"}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-[#64748B]">
                    Reviewer notes: {store.verificationDecisions.find((d) => d.entityId === practitioner.id)?.notes || "No decision recorded yet."}
                  </p>
                  <ul className="mt-2 space-y-1 text-sm">
                    {(store.privateFiles || []).filter((file) => file.entityId === practitioner.id).map((file) => (
                      <li key={file.id}>
                        <a href={`/private-files/${file.id}`} className="text-[#087F78] hover:underline">{file.fileName}</a>
                        <span className="text-[#64748B]"> · {(file.extracted?.flags || []).join(" ") || "No extraction flags"}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <PractitionerReviewButtons practitionerId={practitioner.id} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
