import Link from "@/components/ui/link";
import { PractitionerWizard } from "@/components/onboarding/practitioner-wizard";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/auth/session";

export const metadata = { title: "Practitioner onboarding" };

export default async function PractitionerOnboardingPage() {
  const session = await getSession();
  if (!session) {
    return (
      <div className="container-page py-16">
        <h1 className="section-heading">Sign In To Continue Onboarding</h1>
        <p className="prose-muted mt-3 max-w-xl">
          Practitioner onboarding saves to your account. Sign in as the demonstration practitioner on the login page to try the demonstration workflow.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/login">Log in</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/earnings-calculator?role=practitioner">Earnings Calculator</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-12 md:py-16">
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <p className="eyebrow">Practitioner onboarding</p>
        <h1 className="section-heading mt-3">Build Your Professional Profile</h1>
        <p className="prose-muted mt-3">
          Complete each step at your own pace. You can save and resume. Live clinical assignments require verification.
        </p>
        <p className="mt-3 text-sm">
          <Link href="/earnings-calculator?role=practitioner" className="font-medium text-[#087F78] hover:underline">
            Earnings Calculator
          </Link>
        </p>
      </div>
      <PractitionerWizard />
    </div>
  );
}
