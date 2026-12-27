import Link from "@/components/ui/link";
import { PracticeCostCalculator } from "@/components/marketing/practice-cost-calculator";
import { Button } from "@/components/ui/button";

export const metadata = { title: "For Practitioners" };

const faqs = [
  ["Do I Need To Build A Clinic?", "No. You can request equipped rooms and apply for visiting assignments."],
  ["When Can I Book Live Sessions?", "Demonstration bookings can be explored after signing in. Live clinical access requires verification."],
  ["Are Credentials Shown Publicly?", "Public profiles show verification status. Private documents are never displayed."],
];

export default function Page() {
  return (
    <div>
      <section className="container-page py-16 md:py-24">
        <p className="eyebrow">For Practitioners</p>
        <h1 className="section-heading mt-3 max-w-3xl">Build Your Practice Without Building A Clinic.</h1>
        <p className="prose-muted mt-5 max-w-2xl">
          Access equipped clinical spaces, discover professional opportunities and grow your independent career.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/get-started?role=practitioner">Join as a Practitioner</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/opportunities">Browse opportunities</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/earnings-calculator?role=practitioner">Earnings Calculator</Link>
          </Button>
        </div>
      </section>

      <section className="container-page grid gap-5 pb-16 md:grid-cols-3">
        {[
          ["Independent Practice", "Work on your own terms without a full clinic build-out."],
          ["Equipped Rooms", "Request chairs and treatment rooms with listed equipment and staff."],
          ["Flexible Hours", "Choose sessions that fit your calendar and travel radius."],
          ["Multiple Clinics", "Find assignments in Karachi, Islamabad, Lahore, Peshawar and Quetta."],
          ["Professional Reputation", "Build a public profile with procedures, history and feedback."],
          ["Credential Verification", "Submit qualifications for manual review before live clinical access."],
        ].map(([title, body]) => (
          <div key={title} className="rounded-2xl border border-[#E5EAE9] bg-white p-6">
            <h2 className="text-lg font-semibold text-[#102A36]">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{body}</p>
          </div>
        ))}
      </section>

      <section className="container-page pb-16">
        <h2 className="section-heading">Practitioner Journey</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-4">
          {["Create A Profile", "Submit Credentials", "Find Space Or Work", "Build Repeat Engagements"].map((step, index) => (
            <li key={step} className="rounded-2xl border border-[#E5EAE9] bg-white p-5">
              <p className="text-sm text-[#087F78]">Step {index + 1}</p>
              <p className="mt-2 font-semibold text-[#102A36]">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-page pb-16">
        <PracticeCostCalculator />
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
          <Link href="/get-started?role=practitioner">Join as a Practitioner</Link>
        </Button>
      </section>
    </div>
  );
}
