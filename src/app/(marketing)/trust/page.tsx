import Link from "@/components/ui/link";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Trust & Verification" };

export default function Page() {
  return (
    <div className="container-page py-16 md:py-20">
      <p className="eyebrow">Trust & Verification</p>
      <h1 className="section-heading mt-3 max-w-3xl">Verification Before Clinical Access</h1>
      <p className="prose-muted mt-5 max-w-2xl">
        Credential documents are stored privately and reviewed manually. Practitioners may be approved for specific procedures. Clinics publish only after establishment documentation is accepted. Automated document extraction may be added later. Final decisions remain with human reviewers.
      </p>
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {[
          ["Identity", "Checked privately. Identity documents are never shown on public profiles."],
          ["Registration", "Professional registration is reviewed separately from self-reported experience."],
          ["Qualifications", "Degrees and specialty certifications are reviewed as distinct evidence."],
          ["Procedures", "Procedure experience can be verified independently of general registration."],
        ].map(([title, body]) => (
          <div key={title} className="rounded-2xl border border-[#E5EAE9] bg-white p-6">
            <h2 className="font-semibold text-[#102A36]">{title}</h2>
            <p className="mt-2 text-sm text-[#64748B]">{body}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/get-started">Get Started</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/clinics">Explore Clinics</Link>
        </Button>
      </div>
    </div>
  );
}
