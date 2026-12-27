import { redirect } from "next/navigation";
import { ResourceForm } from "@/components/dashboard/resource-form";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { formatPKR } from "@/lib/utils";
import { ResourceEditForm } from "@/components/dashboard/resource-edit-form";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const clinics = store.clinics.filter((c) => c.ownerUserId === session.userId);
  const resources = store.resources.filter((r) => clinics.some((c) => c.id === r.clinicId));
  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Bookable Resources</h1>
          <p className="mt-1 text-sm text-[#64748B]">Add a demonstration resource, set its rental price and keep availability aligned with clinic hours.</p>
        </div>
        <ResourceForm clinics={clinics.map((clinic) => ({ id: clinic.id, name: clinic.name }))} />
        <div className="space-y-3">
          {resources.map((resource) => (
            <div key={resource.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
              <p className="font-medium text-[#102A36]">{resource.name}</p>
              <p className="text-sm text-[#64748B]">{formatPKR(resource.hourlyPrice)}/hr · {resource.resourceType} · {resource.archived ? "Archived" : resource.available ? "Available" : "Paused"}</p>
              <ResourceEditForm resourceId={resource.id} hourlyPrice={resource.hourlyPrice} available={resource.available} />
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
