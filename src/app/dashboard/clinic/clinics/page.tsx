import Link from "@/components/ui/link";
import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { EmptyState } from "@/components/ui/empty-state";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { formatClinicLocation, formatPKR } from "@/lib/utils";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const clinics = store.clinics.filter((clinic) => clinic.ownerUserId === session.userId);
  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Clinic Profile</h1>
          <p className="mt-1 text-sm text-[#64748B]">Fictional demonstration clinic records and listed rental spaces.</p>
        </div>
        {clinics.length === 0 ? (
          <EmptyState icon={Inbox} title="No Clinics Yet" description="Complete clinic onboarding to add your first location." />
        ) : clinics.map((clinic) => {
          const resources = store.resources.filter((resource) => resource.clinicId === clinic.id);
          return (
            <section key={clinic.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
              <p className="font-medium text-[#102A36]">{clinic.name}</p>
              <p className="mt-1 text-sm text-[#64748B]">{formatClinicLocation(clinic.address, clinic.area, clinic.city)}</p>
              <p className="mt-1 text-sm text-[#64748B]">Verification: {clinic.verificationStatus.replaceAll("_", " ")}</p>
              <p className="mt-3 text-sm leading-relaxed text-[#64748B]">{clinic.description}</p>
              <h2 className="mt-5 font-semibold text-[#102A36]">Listed Rental Spaces</h2>
              <ul className="mt-3 space-y-2">
                {resources.map((resource) => (
                  <li key={resource.id} className="rounded-xl bg-[#FAFBFA] px-3 py-2 text-sm text-[#102A36]">
                    {resource.name} · {resource.resourceType} · {formatPKR(resource.hourlyPrice)}/hr
                  </li>
                ))}
              </ul>
              <Link href={`/clinics/${clinic.slug}`} className="mt-4 inline-block text-sm text-[#087F78] hover:underline">View public profile</Link>
            </section>
          );
        })}
      </div>
    </DashboardShell>
  );
}
