import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { verifyEmailAction } from "@/lib/auth/actions";

export const metadata = { title: "Verify email" };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; token?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="container-page flex justify-center py-16 md:py-24">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Verify Your Email</CardTitle>
          <CardDescription>
            Use the verification link from your email. This page does not display a verification link.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AuthForm
            action={verifyEmailAction}
            submitLabel="Verify email"
            hiddenFields={{ email: params.email || "", token: params.token || "" }}
            fields={params.token ? [] : [{ name: "token", label: "Verification token" }]}
            footer={
              <p className="text-center text-sm text-[#64748B]">
                <Link href="/login" className="text-[#087F78] hover:underline">
                  Back to login
                </Link>
              </p>
            }
          />
        </CardContent>
      </Card>
    </div>
  );
}
