import Image from "next/image";
import Link from "@/components/ui/link";
import {
  BadgeCheck,
  Building2,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { HomepageEarnings } from "@/components/earnings/homepage-earnings";
import { FaqSection } from "@/components/marketing/faq-section";
import { HeroSearch } from "@/components/marketing/hero-search";
import { ExploreDemoButtons } from "@/components/auth/explore-demo-buttons";
import { HowItWorksSection } from "@/components/marketing/how-it-works";
import { ClinicCard } from "@/components/marketplace/clinic-card";
import { OpportunityCard } from "@/components/marketplace/opportunity-card";
import { ProfessionalCard } from "@/components/marketplace/professional-card";
import { Button } from "@/components/ui/button";
import { brand } from "@/lib/brand";
import {
  getOpenOpportunities,
  getPublicPractitioners,
  getPublishedClinics,
} from "@/lib/demo/queries";
import { getDemoStore } from "@/lib/demo/store";
import { summarizeReputation } from "@/lib/reputation/engine";
import { reputationFromStore } from "@/lib/reputation/dataset";

export default async function HomePage() {
  const [clinics, professionals, opportunities] = await Promise.all([
    getPublishedClinics(),
    getPublicPractitioners(),
    getOpenOpportunities(),
  ]);

  const store = await getDemoStore();
  const featuredClinics = clinics.slice(0, 6);
  const featuredPros = professionals.slice(0, 6);
  const latestOpps = opportunities.slice(0, 4);

  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <Image
            src="/images/dental1.jpg"
            alt="Contemporary dental clinic treatment room"
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#102A36]/92 via-[#102A36]/75 to-[#102A36]/35" />
        </div>

        <div className="container-page relative grid min-h-[calc(100vh-7rem)] items-center gap-10 py-16 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="max-w-xl text-white">
            <p className="text-sm font-medium tracking-[0.18em] text-[#7FD4CB] uppercase">
              {brand.name}
            </p>
            <h1 className="mt-4 font-[family-name:var(--font-instrument)] text-5xl leading-[1.05] tracking-[-0.03em] md:text-6xl lg:text-7xl">
              Your Practice.
              <br />
              Your Terms.
            </h1>
            <p className="mt-6 max-w-lg text-base leading-relaxed text-white/80 md:text-lg">
              Rent fully equipped clinical spaces, discover visiting opportunities
              and connect with qualified healthcare professionals across Pakistan.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-white text-[#102A36] hover:bg-[#DDF3EE]">
                <Link href="/clinics">Rent a Clinic</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/30 bg-transparent text-white hover:bg-white/10"
              >
                <Link href="/get-started?role=clinic">List Your Clinic</Link>
              </Button>
            </div>
          </div>

          <div className="space-y-4 lg:pt-10">
            <HeroSearch />
            <ExploreDemoButtons />
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { href: "/clinics", title: "Rent A Clinic", body: "Find equipped chairs and treatment rooms by neighbourhood, date and price." },
            { href: "/professionals", title: "Find A Specialist", body: "Review verified professional profiles, procedures and availability." },
            { href: "/opportunities", title: "Find Work", body: "Browse visiting assignments with clear hours, location and compensation." },
          ].map((item) => (
            <Link key={item.href} href={item.href} className="rounded-2xl border border-[#E5EAE9] bg-white p-6 transition hover:border-[#087F78]/40">
              <h2 className="text-xl font-semibold text-[#102A36]">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{item.body}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-page py-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Featured clinics</p>
            <h2 className="section-heading mt-3">Spaces Ready For Practice</h2>
          </div>
          <Button asChild variant="outline" className="hidden sm:inline-flex">
            <Link href="/clinics">View all</Link>
          </Button>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {featuredClinics.map(({ clinic, resource, resources }) => {
            const summary = summarizeReputation(reputationFromStore(store), "clinic", clinic.id);
            return (
              <ClinicCard
                key={clinic.id}
                clinic={clinic}
                resource={resource}
                resources={resources}
                publishedRating={summary.overall}
                publishedReviewCount={summary.reviewCount}
              />
            );
          })}
        </div>
      </section>

      <HomepageEarnings />

      <HowItWorksSection />

      <section className="surface-grid py-20">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Explore specialties</p>
            <h2 className="section-heading mt-3">Dentistry And Dermatology First</h2>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              {
                title: "Dentistry",
                icon: Sparkles,
                body: "Chair rentals, visiting endodontists, orthodontic coverage and cosmetic sessions.",
              },
              {
                title: "Dermatology",
                icon: Stethoscope,
                body: "Consultation rooms, laser suites and locum dermatology coverage.",
              },
              {
                title: "Aesthetic Medicine",
                icon: Building2,
                body: "Within the clinical scope of dentistry and dermatology practices.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-[#E5EAE9] bg-white/90 p-7 backdrop-blur"
              >
                <item.icon className="h-5 w-5 text-[#087F78]" />
                <h3 className="mt-4 text-xl font-semibold text-[#102A36]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-20">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Featured professionals</p>
            <h2 className="section-heading mt-3">Verified Practitioners</h2>
            <p className="prose-muted mt-3 max-w-xl">
              Only approved profiles with consent appear in public discovery.
            </p>
          </div>
          <Button asChild variant="outline" className="hidden sm:inline-flex">
            <Link href="/professionals">Browse directory</Link>
          </Button>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {featuredPros.map((practitioner) => {
            const summary = summarizeReputation(reputationFromStore(store), "practitioner", practitioner.id);
            return (
              <ProfessionalCard
                key={practitioner.id}
                practitioner={practitioner}
                publishedRating={summary.overall}
                publishedReviewCount={summary.reviewCount}
              />
            );
          })}
        </div>
      </section>

      <section className="bg-[#102A36] py-20 text-white">
        <div className="container-page">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold tracking-[0.14em] text-[#7FD4CB] uppercase">
                Latest opportunities
              </p>
              <h2 className="mt-3 font-[family-name:var(--font-instrument)] text-4xl tracking-[-0.02em]">
                Assignments Open Now
              </h2>
            </div>
            <Button
              asChild
              variant="outline"
              className="hidden border-white/20 bg-transparent text-white hover:bg-white/10 sm:inline-flex"
            >
              <Link href="/opportunities">View all</Link>
            </Button>
          </div>
          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            {latestOpps.map(({ opportunity, clinic }) => (
              <div key={opportunity.id} className="[&_*]:border-white/10">
                <OpportunityCard opportunity={opportunity} clinic={clinic} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-20">
        <div className="max-w-2xl">
          <p className="eyebrow">Reviews and marketplace reputation</p>
          <h2 className="section-heading mt-3">Feedback From Completed Professional Engagements</h2>
          <p className="prose-muted mt-3">
            Practitioners and clinics can review each other after a completed rental or assignment. Demonstration ratings stay separate from credential verification.
          </p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            ["Two-Sided Reviews", "Each party can review a completed engagement once. Feedback stays hidden until both submit or the review period ends."],
            ["Published Reputation", "Public scores use published demonstration reviews only. New profiles are labelled when review history is limited."],
            ["Separate From Credentials", "A high rating never replaces qualification checks or procedure approval."],
          ].map(([title, body]) => (
            <div key={title} className="rounded-2xl border border-[#E5EAE9] bg-white p-6">
              <h3 className="text-lg font-semibold text-[#102A36]">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page py-20">
        <div className="grid items-center gap-10 rounded-[2rem] border border-[#E5EAE9] bg-white p-8 md:grid-cols-2 md:p-12">
          <div>
            <p className="eyebrow">Trust and verification</p>
            <h2 className="section-heading mt-3">Credentials Before Clinical Access</h2>
            <p className="prose-muted mt-4">
              Clinova reviews practitioner registrations, clinic documentation and
              supporting evidence through a manual verification workflow. Document
              extraction may be added later. Final suitability decisions remain
              with authorized human reviewers.
            </p>
            <Button asChild className="mt-6" variant="dark">
              <Link href="/trust">Learn about verification</Link>
            </Button>
          </div>
          <div className="space-y-4">
            {[
              {
                icon: ShieldCheck,
                title: "Credential Review",
                body: "Identity, registration and qualification documents are stored privately and reviewed manually.",
              },
              {
                icon: BadgeCheck,
                title: "Procedure-Level Approval",
                body: "Administrators can approve practitioners for specific procedures after evidence review.",
              },
              {
                icon: Building2,
                title: "Clinic Approval",
                body: "Listings publish only after establishment documentation and authority to list are accepted.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex gap-4 rounded-2xl border border-[#E5EAE9] bg-[#FAFBFA] p-5"
              >
                <item.icon className="mt-0.5 h-5 w-5 shrink-0 text-[#087F78]" />
                <div>
                  <h3 className="font-semibold text-[#102A36]">{item.title}</h3>
                  <p className="mt-1 text-sm text-[#64748B]">{item.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <FaqSection />

      <section className="container-page pb-20">
        <div className="overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#102A36_0%,#087F78_100%)] px-8 py-14 text-center text-white md:px-16">
          <h2 className="font-[family-name:var(--font-instrument)] text-4xl tracking-[-0.02em] md:text-5xl">
            Build Your Future In Healthcare.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-white/80">
            Join Clinova as an independent practitioner or register your clinic
            to list facilities and find qualified professionals.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="bg-white text-[#102A36] hover:bg-[#DDF3EE]">
              <Link href="/get-started?role=practitioner">
                Join as a Practitioner
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/30 bg-transparent text-white hover:bg-white/10"
            >
              <Link href="/get-started?role=clinic">List Your Clinic</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
