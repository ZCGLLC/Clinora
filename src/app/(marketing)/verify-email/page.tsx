import { cookies } from "next/headers";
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
  const preview = (await cookies()).get("clinova_mail_preview")?.value;
  return (
    <div className="container-page flex justify-center py-16 md:py-24">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Verify Your Email</CardTitle>
          <CardDescription>
            A verification link was placed in the local email capture. No email leaves this preview.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {preview ? (
            <p className="rounded-xl bg-[#FAFBFA] p-3 text-sm text-[#102A36]">
              Local email capture:{" "}
              <Link href={preview} className="text-[#087F78] hover:underline">
                Open verification link
              </Link>
            </p>
          ) : null}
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
