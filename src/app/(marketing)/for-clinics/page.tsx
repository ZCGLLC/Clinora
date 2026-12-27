import Link from "@/components/ui/link";
import { RevenueCalculator } from "@/components/marketing/revenue-calculator";
import { Button } from "@/components/ui/button";

export const metadata = { title: "For Clinics" };

const faqs = [
  ["Can I Keep Control Of Pricing?", "Yes. You set rental rates, approve requests and decide which resources are listed."],
  ["Does Clinova Guarantee Occupancy?", "No. Utilization depends on demand, availability and your listing quality."],
  ["Are Listings Public Immediately?", "Demonstration listings can be explored now. Live publishing requires verification."],
];

export default function Page() {
  return (
    <div>
      <section className="container-page py-16 md:py-24">
        <p className="eyebrow">For Clinics</p>
        <h1 className="section-heading mt-3 max-w-3xl">Make Every Chair Count.</h1>
        <p className="prose-muted mt-5 max-w-2xl">
          Turn unused clinical space into additional revenue and access qualified professionals when your clinic needs them.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/get-started?role=clinic">Register Your Clinic</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/clinics">Explore clinic listings</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/earnings-calculator?role=clinic">Earnings Calculator</Link>
          </Button>
        </div>
      </section>

      <section className="container-page grid gap-5 pb-16 md:grid-cols-3">
        {[
          ["How Clinic Sharing Works", "List a chair or room, set availability, then approve practitioner requests."],
          ["Monetize Unused Capacity", "Offer idle hours without changing your core patient schedule."],
          ["Find Visiting Professionals", "Post assignments and review practitioners against procedure requirements."],
          ["Manage Bookings", "Track requested, confirmed and completed sessions from one dashboard."],
          ["Keep Control", "You decide pricing, approvals and which resources remain private."],
          ["Verification And Trust", "Clinic documentation is reviewed before a listing is treated as approved."],
        ].map(([title, body]) => (
          <div key={title} className="rounded-2xl border border-[#E5EAE9] bg-white p-6">
            <h2 className="text-lg font-semibold text-[#102A36]">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{body}</p>
          </div>
        ))}
      </section>

      <section className="container-page pb-16">
        <RevenueCalculator />
      </section>

      <section className="container-page pb-20">
        <h2 className="section-heading">Frequently Asked Questions</h2>
        <div className="mt-6 space-y-4">
          {faqs.map(([q, a]) => (
            <div key={q} className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
              <h3 className="font-semibold text-[#102A36]">{q}</h3>
              <p className="mt-2 text-sm text-[#64748B]">{a}</p>
            </div>
          ))}
        </div>
        <Button asChild className="mt-8">
          <Link href="/get-started?role=clinic">Register Your Clinic</Link>
        </Button>
      </section>
    </div>
  );
}
