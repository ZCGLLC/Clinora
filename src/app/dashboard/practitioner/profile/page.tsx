import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { practitionerNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("practitioner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const practitioner = store.practitioners.find((item) => item.userId === session.userId);
  return (
    <DashboardShell session={session} title="Practitioner" items={practitionerNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Professional Profile</h1>
          <p className="mt-1 text-sm text-[#64748B]">Fictional demonstration profile. Marketplace ratings are shown separately from qualifications.</p>
        </div>
        <section className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
          <p className="font-medium text-[#102A36]">{practitioner?.displayName || session.fullName}</p>
          <p className="mt-1 text-sm text-[#64748B]">{practitioner?.designation || practitioner?.primarySpecialty}</p>
          <p className="mt-3 text-sm text-[#64748B]">Profile completion: {practitioner?.profileCompletion ?? 0}%</p>
          <div className="mt-2 h-2 rounded-full bg-[#F3F6F5]">
            <div className="h-2 rounded-full bg-[#087F78]" style={{ width: `${practitioner?.profileCompletion ?? 0}%` }} />
          </div>
          <p className="mt-3 text-sm text-[#64748B]">Verification status: {practitioner?.verificationStatus.replaceAll("_", " ") || "Not started"}</p>
        </section>
        <section className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
          <h2 className="font-semibold text-[#102A36]">Professional Qualifications</h2>
          <p className="mt-2 text-sm text-[#64748B]">{practitioner?.education} · {practitioner?.institution}</p>
          <p className="mt-1 text-sm text-[#64748B]">{practitioner?.yearsExperience} years of listed experience</p>
          <ul className="mt-3 space-y-1 text-sm text-[#102A36]">
            {(practitioner?.subspecialties || []).map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>
        <section className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
          <h2 className="font-semibold text-[#102A36]">Procedure Experience</h2>
          <p className="mt-1 text-sm text-[#64748B]">Procedure verification is separate from marketplace reviews. A high rating does not approve a restricted procedure.</p>
          <ul className="mt-3 space-y-2 text-sm">
            {(practitioner?.procedures || []).map((procedure) => (
              <li key={procedure.id} className="flex flex-wrap justify-between gap-2 rounded-xl bg-[#FAFBFA] px-3 py-2">
                <span className="text-[#102A36]">{procedure.name}</span>
                <span className="text-[#64748B]">{procedure.source.replaceAll("_", " ")} · {procedure.yearsExperience} yrs</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </DashboardShell>
  );
}
