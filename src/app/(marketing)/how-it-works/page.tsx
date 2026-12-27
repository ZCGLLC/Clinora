import Link from "@/components/ui/link";
import { Button } from "@/components/ui/button";
import { HowItWorksSection } from "@/components/marketing/how-it-works";

export const metadata = { title: "How It Works" };

export default function Page() {
  return (
    <div>
      <section className="container-page py-16 md:py-20">
        <p className="eyebrow">How It Works</p>
        <h1 className="section-heading mt-3 max-w-3xl">How Clinova Works</h1>
        <p className="prose-muted mt-5 max-w-2xl">Clinova connects independent practitioners with clinics that have available infrastructure or need temporary clinical coverage. Create a profile, complete verification, then rent space or apply for opportunities.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild><Link href="/get-started">Get Started</Link></Button>
          <Button asChild variant="outline"><Link href="/clinics">Explore Clinics</Link></Button>
        </div>
      </section>
      <HowItWorksSection />
    </div>
  );
}
