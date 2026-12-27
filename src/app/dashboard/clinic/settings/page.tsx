import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { clinicNav } from "@/components/dashboard/nav-items";
import { getSession } from "@/lib/auth/session";
import { getDemoStore } from "@/lib/demo/store";
import { AuthForm } from "@/components/auth/auth-form";
import { changePasswordAction } from "@/lib/auth/actions";
import { AccountSettingsForm } from "@/components/dashboard/account-settings-form";

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("clinic_owner") && !session.roles.includes("admin")) redirect("/dashboard");
  const store = await getDemoStore();
  const clinics = store.clinics.filter((clinic) => clinic.ownerUserId === session.userId);
  const user = store.users.find((item) => item.id === session.userId);
  return (
    <DashboardShell session={session} title="Clinic owner" items={clinicNav}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#102A36]">Account Settings</h1>
          <p className="mt-1 text-sm text-[#64748B]">Demonstration account details. Production sign-in is unchanged.</p>
        </div>
        <section className="rounded-2xl border border-[#E5EAE9] bg-white p-5 text-sm">
          <p className="text-[#102A36]">{session.fullName}</p>
          <p className="mt-1 text-[#64748B]">{session.email}</p>
          <p className="mt-3 text-[#64748B]">Clinics on this demonstration account: {clinics.map((clinic) => clinic.name).join(", ") || "None"}</p>
          <p className="mt-3 text-[#64748B]">{user?.isDemo ? "Use Switch Demo Role in the banner to open the practitioner demonstration. Reset demo restores the fictional records." : "This is your Clinova account. Demo role switching is not available here."}</p>
          <AccountSettingsForm preferredName={user?.preferredName || session.fullName} notifyByEmail={user?.notifyByEmail !== false} />
        </section>
        <section className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
          <h2 className="font-semibold text-[#102A36]">Change Password</h2>
          <div className="mt-3">
            <AuthForm
              action={changePasswordAction}
              submitLabel="Update password"
              fields={[
                { name: "currentPassword", label: "Current password", type: "password" },
                { name: "nextPassword", label: "New password", type: "password" },
              ]}
            />
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}
