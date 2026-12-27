import Link from "@/components/ui/link";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { formatClinicLocation, formatPKR } from "@/lib/utils";
import { lowestStartingPrice } from "@/lib/demo/pricing";
import { ListingPublishButton } from "@/components/dashboard/listing-publish-button";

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
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Manage Listings</h1>
          <p className="mt-1 text-sm text-[#64748B]">Review published demonstration listings and their starting prices.</p>
        </div>
        <div className="space-y-3">
          {clinics.map((clinic) => {
            const resources = store.resources.filter((resource) => resource.clinicId === clinic.id);
            return (
              <div key={clinic.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-4">
                <p className="font-medium text-[#102A36]">{clinic.name}</p>
                <p className="mt-1 text-sm text-[#64748B]">
                  {formatClinicLocation(clinic.address, clinic.area, clinic.city)} · {clinic.published ? "Published" : "Unpublished"} · from {formatPKR(lowestStartingPrice(resources))}/hr
                </p>
                <Link href={`/clinics/${clinic.slug}`} className="mt-2 inline-block text-sm text-[#087F78] hover:underline">
                  View public listing
                </Link>
                <ListingPublishButton clinicId={clinic.id} published={clinic.published} />
              </div>
            );
          })}
        </div>
      </div>
    </DashboardShell>
  );
}
