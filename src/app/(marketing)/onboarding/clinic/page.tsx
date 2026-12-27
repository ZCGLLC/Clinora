import Link from "@/components/ui/link";
import { ClinicWizard } from "@/components/onboarding/clinic-wizard";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/auth/session";

export const metadata = { title: "Clinic onboarding" };

export default async function ClinicOnboardingPage() {
  const session = await getSession();
  if (!session) {
    return (
      <div className="container-page py-16">
        <h1 className="section-heading">Sign In To Register A Clinic</h1>
        <p className="prose-muted mt-3 max-w-xl">
          Clinic onboarding saves to your account. Sign in as the demonstration clinic owner on the login page to try the demonstration workflow.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/login">Log in</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/earnings-calculator?role=clinic">Earnings Calculator</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-12 md:py-16">
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <p className="eyebrow">Clinic onboarding</p>
        <h1 className="section-heading mt-3">Register Your Clinic</h1>
        <p className="prose-muted mt-3">
          List facilities, set pricing, and submit documentation for review before publishing.
        </p>
        <p className="mt-3 text-sm">
          <Link href="/earnings-calculator?role=clinic" className="font-medium text-[#087F78] hover:underline">
            Earnings Calculator
          </Link>
        </p>
      </div>
      <ClinicWizard />
    </div>
  );
}
