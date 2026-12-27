import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { registerAction } from "@/lib/auth/actions";

export const metadata = { title: "Create account" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const params = await searchParams;
  const role = params.role === "clinic" ? "clinic_owner" : "practitioner";
  const title =
    role === "clinic_owner" ? "Register Your Clinic Account" : "Join As A Professional";

  return (
    <div className="container-page flex justify-center py-16 md:py-24">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            Create your Clinova account. Verify the local capture link before signing in. The interactive demo stays separate.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AuthForm
            action={registerAction}
            submitLabel="Create account"
            hiddenFields={{ role }}
            fields={[
              { name: "fullName", label: "Full name", placeholder: "Your legal name" },
              { name: "email", label: "Email", type: "email" },
              { name: "phone", label: "Phone", required: false, placeholder: "+92 …" },
              { name: "password", label: "Password", type: "password" },
            ]}
            footer={
              <p className="text-center text-sm text-[#64748B]">
                Review earnings first?{" "}
                <Link
                  href={role === "clinic_owner" ? "/earnings-calculator?role=clinic" : "/earnings-calculator?role=practitioner"}
                  className="text-[#087F78] hover:underline"
                >
                  Earnings Calculator
                </Link>
                <br />
                Already registered?{" "}
                <Link href="/login" className="text-[#087F78] hover:underline">
                  Log in
                </Link>
              </p>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
