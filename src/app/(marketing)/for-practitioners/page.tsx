import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = { title: "For Practitioners" };

export default function Page() {
  return (
    <div>
      <section className="container-page py-16 md:py-20">
        <p className="eyebrow">For Practitioners</p>
        <h1 className="section-heading mt-3 max-w-3xl">For Practitioners</h1>
        <p className="prose-muted mt-5 max-w-2xl">Discover equipped clinics across Karachi, apply for visiting assignments, and grow an independent practice without investing in a full clinic build-out.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild><Link href="/get-started">Get Started</Link></Button>
          <Button asChild variant="outline"><Link href="/clinics">Explore Clinics</Link></Button>
        </div>
      </section>
      
    </div>
  );
}
