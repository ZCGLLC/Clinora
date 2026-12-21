import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { loginAction } from "@/lib/auth/actions";
import { demoAccountsConfigured } from "@/lib/config";

export const metadata = { title: "Log In" };

export default function LoginPage() {
  const demoReady = demoAccountsConfigured();

  return (
    <div className="container-page flex justify-center py-16 md:py-24">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Welcome back</CardTitle>
          <CardDescription>Sign in to your Clinora account.</CardDescription>
        </CardHeader>
        <CardContent>
          <AuthForm
            action={loginAction}
            submitLabel="Log in"
            fields={[
              { name: "email", label: "Email", type: "email", placeholder: "you@clinic.com" },
              { name: "password", label: "Password", type: "password" },
            ]}
            footer={
              <div className="space-y-3 text-center text-sm text-[#64748B]">
                <p>
                  <Link href="/forgot-password" className="text-[#087F78] hover:underline">
                    Forgot password?
                  </Link>
                </p>
                <p>
                  New to Clinora?{" "}
                  <Link href="/get-started" className="text-[#087F78] hover:underline">
                    Get started
                  </Link>
                </p>
                <div className="rounded-xl bg-[#F3F6F5] p-3 text-left text-xs leading-relaxed">
                  <p className="font-medium text-[#102A36]">Demonstration mode</p>
                  {demoReady ? (
                    <p className="mt-1">
                      Seeded exploration accounts are available when{" "}
                      <code className="text-[11px]">CLINORA_DEMO_PASSWORD</code> is configured
                      for this environment. You can also register a new account.
                    </p>
                  ) : (
                    <p className="mt-1">
                      Register a new account to explore, or configure{" "}
                      <code className="text-[11px]">CLINORA_DEMO_PASSWORD</code> to enable
                      seeded demonstration logins.
                    </p>
                  )}
                </div>
              </div>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
