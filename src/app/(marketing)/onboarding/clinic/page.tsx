import Link from "next/link";
import { ClinicWizard } from "@/components/onboarding/clinic-wizard";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/auth/session";

export const metadata = { title: "Clinic onboarding" };

export default async function ClinicOnboardingPage() {
  const session = await getSession();
  if (!session) {
    return (
      <div className="container-page py-16">
        <h1 className="section-heading">Sign in to register a clinic</h1>
        <p className="prose-muted mt-3 max-w-xl">
          Clinic onboarding saves to your account. Use Explore as a Clinic Owner on the login page to try the demonstration workflow.
        </p>
        <Button asChild className="mt-6">
          <Link href="/login">Log in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container-page py-12 md:py-16">
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <p className="eyebrow">Clinic onboarding</p>
        <h1 className="section-heading mt-3">Register your clinic</h1>
        <p className="prose-muted mt-3">
          List facilities, set pricing, and submit documentation for review before publishing.
        </p>
      </div>
      <ClinicWizard />
    </div>
  );
}
