import { ClinicWizard } from "@/components/onboarding/clinic-wizard";

export const metadata = { title: "Clinic onboarding" };

export default function ClinicOnboardingPage() {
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
