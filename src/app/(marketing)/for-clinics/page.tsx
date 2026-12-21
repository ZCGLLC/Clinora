import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = { title: "For Clinics" };

export default function Page() {
  return (
    <div>
      <section className="container-page py-16 md:py-20">
        <p className="eyebrow">For Clinics</p>
        <h1 className="section-heading mt-3 max-w-3xl">For Clinics</h1>
        <p className="prose-muted mt-5 max-w-2xl">List dental chairs, treatment rooms and supporting services. Post opportunities when you need visiting professionals. Approve bookings and manage utilisation from one dashboard.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild><Link href="/get-started">Get Started</Link></Button>
          <Button asChild variant="outline"><Link href="/clinics">Explore Clinics</Link></Button>
        </div>
      </section>
      
    </div>
  );
}
