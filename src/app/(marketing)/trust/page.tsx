import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Trust & Verification" };

export default function Page() {
  return (
    <div>
      <section className="container-page py-16 md:py-20">
        <p className="eyebrow">Trust & Verification</p>
        <h1 className="section-heading mt-3 max-w-3xl">Trust & Verification</h1>
        <p className="prose-muted mt-5 max-w-2xl">Credential documents are stored privately and reviewed manually. Practitioners may be approved for specific procedures. Clinics publish only after establishment documentation is accepted. AI assistance is planned for document extraction — final decisions remain with human reviewers.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild><Link href="/get-started">Get Started</Link></Button>
          <Button asChild variant="outline"><Link href="/clinics">Explore Clinics</Link></Button>
        </div>
      </section>
      
    </div>
  );
}
