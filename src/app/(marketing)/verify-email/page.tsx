import Link from "@/components/ui/link";
import { cookies } from "next/headers";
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
  let preview = (await cookies()).get("clinova_mail_preview")?.value || "";
  for (let i = 0; i < 3 && preview.startsWith("%"); i += 1) {
    try { preview = decodeURIComponent(preview); } catch { break; }
  }
  const ownLink = preview.startsWith("/verify-email?") && (!params.email || preview.includes(encodeURIComponent(params.email)) || preview.includes(params.email)) ? preview : "";
  return (
    <div className="container-page flex justify-center py-16 md:py-24">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Verify Your Email</CardTitle>
          <CardDescription>
            Open the verification link for the account you just created. Password reset links are not shown here.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {ownLink ? (
            <Link href={ownLink} className="inline-block text-sm text-[#087F78] hover:underline">
              Open verification link
            </Link>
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
