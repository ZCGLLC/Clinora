import Link from "@/components/ui/link";
import { ExploreDemoButtons } from "@/components/auth/explore-demo-buttons";
import { AuthForm } from "@/components/auth/auth-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { loginAction } from "@/lib/auth/actions";
import { isDemoMode } from "@/lib/config";

export const metadata = { title: "Log In" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; expired?: string }>;
}) {
  const demo = isDemoMode();
  const params = await searchParams;
  const email = typeof params.email === "string" && params.email.includes("@") ? params.email.slice(0, 120) : "";

  return (
    <div className="container-page flex justify-center py-16 md:py-24">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <h1 className="sr-only">Log In</h1>
          <CardTitle>Welcome Back</CardTitle>
          <CardDescription>Sign in to your Clinova account.</CardDescription>
        </CardHeader>
        <CardContent>
          {params.expired === "demo" ? (
            <p role="status" className="mb-4 rounded-xl bg-[#FFFBEB] p-3 text-sm text-[#102A36]">
              Your demo session has expired. Demo workspaces are kept for 7 days. Start a new demo below or sign in to your Clinova account.
            </p>
          ) : params.expired === "session" ? (
            <p role="status" className="mb-4 rounded-xl bg-[#FFFBEB] p-3 text-sm text-[#102A36]">
              Your session has ended. Sign in again to continue where you left off.
            </p>
          ) : null}
          <AuthForm
            action={loginAction}
            submitLabel="Log in"
            fields={[
              { name: "email", label: "Email", type: "email", placeholder: "you@clinic.com", defaultValue: email },
              { name: "password", label: "Password", type: "password" },
            ]}
            footer={
              <div className="space-y-4 text-center text-sm text-[#64748B]">
                <p>
                  <Link href="/forgot-password" className="text-[#087F78] hover:underline">
                    Forgot password?
                  </Link>
                </p>
                <p>
                  New to Clinova?{" "}
                  <Link href="/get-started" className="text-[#087F78] hover:underline">
                    Get started
                  </Link>
                </p>
                {demo ? <ExploreDemoButtons /> : null}
              </div>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
