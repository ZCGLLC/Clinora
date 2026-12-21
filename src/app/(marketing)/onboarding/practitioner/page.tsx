import { PractitionerWizard } from "@/components/onboarding/practitioner-wizard";

export const metadata = { title: "Practitioner onboarding" };

export default function PractitionerOnboardingPage() {
  return (
    <div className="container-page py-12 md:py-16">
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <p className="eyebrow">Practitioner onboarding</p>
        <h1 className="section-heading mt-3">Build your professional profile</h1>
        <p className="prose-muted mt-3">
          Complete each step at your own pace. You can save and resume. Live clinical assignments require verification.
        </p>
      </div>
      <PractitionerWizard />
    </div>
  );
}
