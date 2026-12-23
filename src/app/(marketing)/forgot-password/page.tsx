import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requestPasswordResetAction } from "@/lib/auth/actions";

export const metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <div className="container-page flex justify-center py-16 md:py-24">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Reset Your Password</CardTitle>
          <CardDescription>
            When email delivery is configured, reset instructions are sent only to the account inbox.
            Demonstration mode does not email reset links.
          </CardDescription>
        </CardHeader>
        <CardContent>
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
