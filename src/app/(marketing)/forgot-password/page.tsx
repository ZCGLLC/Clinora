import Link from "next/link";
import { cookies } from "next/headers";
import { AuthForm } from "@/components/auth/auth-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requestPasswordResetAction } from "@/lib/auth/actions";

export const metadata = { title: "Forgot password" };

export default async function ForgotPasswordPage() {
  const preview = (await cookies()).get("clinova_mail_preview")?.value;
  return (
    <div className="container-page flex justify-center py-16 md:py-24">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Reset Your Password</CardTitle>
          <CardDescription>
            Reset links are placed in the local email capture. No email leaves this preview.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {preview?.startsWith("/reset-password") ? (
            <p className="rounded-xl bg-[#FAFBFA] p-3 text-sm text-[#102A36]">
              Local email capture:{" "}
              <Link href={preview} className="text-[#087F78] hover:underline">
                Open reset link
              </Link>
            </p>
          ) : null}
          <AuthForm
            action={requestPasswordResetAction}
            submitLabel="Send reset link"
            fields={[{ name: "email", label: "Email", type: "email" }]}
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
