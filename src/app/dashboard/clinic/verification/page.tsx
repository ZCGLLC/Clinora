import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { VerificationPanel } from "@/components/dashboard/verification-panel";
import Link from "@/components/ui/link";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const clinics = store.clinics.filter((c) => c.ownerUserId === session.userId);
  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Verification Center</h1>
          <p className="mt-1 text-sm text-[#64748B]">Fictional demonstration records for product exploration.</p>
        </div>
        
        <div className="space-y-3">
          {clinics.map((clinic) => (
            <section key={clinic.id} className="rounded-2xl border border-[#E5EAE9] bg-white p-5 text-sm">
              <h2 className="font-semibold text-[#102A36]">{clinic.name}</h2>
              <p className="mt-2 capitalize text-[#64748B]">Status: {clinic.verificationStatus.replaceAll("_", " ")}</p>
              <p className="mt-2 text-[#64748B]">{clinic.verificationStatus === "verified" ? "This clinic can publish after the approved checks." : "Next step: complete clinic onboarding and submit the missing registration evidence."}</p>
              <Link href="/onboarding/clinic" className="mt-3 inline-block text-[#087F78] hover:underline">Open clinic onboarding</Link>
              <VerificationPanel
                entityType="clinic"
                files={(store.privateFiles || []).filter((file) => file.entityId === clinic.id).map((file) => ({ id: file.id, fileName: file.fileName, flags: file.extracted?.flags || [] }))}
              />
            </section>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
