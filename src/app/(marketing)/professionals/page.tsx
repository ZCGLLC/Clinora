import Link from "next/link";
import { ProfessionalCard } from "@/components/marketplace/professional-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { KARACHI_AREAS } from "@/lib/demo/constants";
import { filterPractitioners } from "@/lib/demo/search";
import { getPublicPractitioners } from "@/lib/demo/queries";
import { getDemoStore } from "@/lib/demo/store";
import { matchReasons, practitionerMatchesReputation, rankByPreference, sortByReputation } from "@/lib/reputation/search";
import { summarizeReputation } from "@/lib/reputation/engine";
import { reputationFromStore } from "@/lib/reputation/dataset";
import { PreferencePanel } from "@/components/marketplace/preference-panel";
import { FilterShell } from "@/components/marketplace/filter-shell";

export const metadata = { title: "Find Professionals" };

export default async function ProfessionalsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const store = await getDemoStore();
  const all = await getPublicPractitioners();
  const priorities = (params.priorities || "").split(",").filter(Boolean);
  const sorted = sortByReputation(
    filterPractitioners(all, params).filter((practitioner) => practitionerMatchesReputation(store, practitioner, params)),
    params.sort,
    (practitioner) => {
      const summary = summarizeReputation(reputationFromStore(store), "practitioner", practitioner.id);
      return {
        rating: summary.overall,
        reviews: summary.reviewCount,
        completed: summary.completedEngagements,
        repeat: summary.repeatRate,
        response: summary.responseHours,
        experience: practitioner.yearsExperience,
        price: practitioner.hourlyRateExpectation || 0,
        availability: Object.values(practitioner.availability).filter((slots) => slots.length > 0).length,
      };
    },
  );
  function practitionerFacts(practitioner: (typeof sorted)[number]) {
    const summary = summarizeReputation(reputationFromStore(store), "practitioner", practitioner.id);
    return {
      qualifications: practitioner.verificationStatus === "verified",
      experience: practitioner.procedures.some((item) => item.source === "verified"),
      availability: Object.values(practitioner.availability).some((slots) => slots.length > 0),
      location: Boolean(params.location) && params.location !== "Karachi" && practitioner.preferredLocations.includes(params.location || ""),
      reputation: (summary.overall || 0) >= 4,
      reliability: (summary.categories.find((item) => item.key === "reliability")?.average || 0) >= 4,
      punctuality: (summary.categories.find((item) => item.key === "punctuality")?.average || 0) >= 4,
      compensation: Boolean(params.maxRate) && (practitioner.hourlyRateExpectation || 0) <= Number(params.maxRate),
    };
  }
  const filtered = !params.sort && priorities.length > 0
    ? rankByPreference(sorted, (practitioner) => matchReasons(priorities, practitionerFacts(practitioner)).length)
    : sorted;
  const compare = (params.compare || "").split(",").filter(Boolean).slice(0, 3);

  return (
    <div className="container-page py-12 md:py-16">
      <p className="eyebrow">Professional directory</p>
      <h1 className="section-heading mt-3">Find a specialist</h1>
      <p className="prose-muted mt-3 max-w-2xl">
        Search by specialty, procedure, location and availability. Public profiles never include identity documents.
      </p>
      <FilterShell resultCount={filtered.length}>
      <form method="get" className="grid gap-3 rounded-2xl border border-[#E5EAE9] bg-white p-4 md:grid-cols-3">
        <div>
          <Label htmlFor="location">Location</Label>
          <Select id="location" name="location" defaultValue={params.location || params.city || "Karachi"} className="mt-1.5">
            <option>Karachi</option>
            {KARACHI_AREAS.map((area) => (
              <option key={area}>{area}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="specialty">Specialty</Label>
          <Select id="specialty" name="specialty" defaultValue={params.specialty || "Any"} className="mt-1.5">
            <option>Any</option>
            <option>Dentistry</option>
            <option>Dermatology</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="subspecialty">Subspecialty</Label>
          <Input id="subspecialty" name="subspecialty" defaultValue={params.subspecialty || ""} className="mt-1.5" placeholder="Endodontics" />
        </div>
        <div>
          <Label htmlFor="procedure">Procedure</Label>
          <Input id="procedure" name="procedure" placeholder="Root canal treatment" defaultValue={params.procedure || params.service || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="qualification">Qualification</Label>
          <Input id="qualification" name="qualification" defaultValue={params.qualification || ""} className="mt-1.5" placeholder="BDS, MDS, FCPS" />
        </div>
        <div>
          <Label htmlFor="minExperience">Minimum experience</Label>
          <Input id="minExperience" name="minExperience" type="number" min="0" placeholder="Years" defaultValue={params.minExperience || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="language">Language</Label>
          <Select id="language" name="language" defaultValue={params.language || ""} className="mt-1.5">
            <option value="">Any</option>
            <option>English</option>
            <option>Urdu</option>
            <option>Sindhi</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="date">Available date</Label>
          <Input id="date" name="date" type="date" defaultValue={params.date || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="start">Start time</Label>
          <Input id="start" name="start" type="time" defaultValue={params.start || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="end">End time</Label>
          <Input id="end" name="end" type="time" defaultValue={params.end || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="travel">Minimum travel radius (km)</Label>
          <Input id="travel" name="travel" type="number" min="0" defaultValue={params.travel || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="minRate">Minimum hourly rate</Label>
          <Input id="minRate" name="minRate" type="number" min="0" placeholder="PKR" defaultValue={params.minRate || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="maxRate">Maximum hourly rate</Label>
          <Input id="maxRate" name="maxRate" type="number" min="0" placeholder="PKR" defaultValue={params.maxRate || ""} className="mt-1.5" />
        </div>
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" name="verifiedExperience" value="1" defaultChecked={params.verifiedExperience === "1"} />
          Verified procedural experience
        </label>
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" name="verified" value="1" defaultChecked={params.verified === "1"} />
          Verified professionals
        </label>
        <div>
          <Label htmlFor="minRating">Minimum overall rating</Label>
          <Input id="minRating" name="minRating" type="number" min="1" max="5" step="0.1" defaultValue={params.minRating || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="minReviews">Minimum review count</Label>
          <Input id="minReviews" name="minReviews" type="number" min="0" defaultValue={params.minReviews || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="professionalism">Professionalism rating</Label>
          <Input id="professionalism" name="professionalism" type="number" min="1" max="5" step="0.1" defaultValue={params.professionalism || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="punctuality">Punctuality rating</Label>
          <Input id="punctuality" name="punctuality" type="number" min="1" max="5" step="0.1" defaultValue={params.punctuality || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="communicationRating">Communication rating</Label>
          <Input id="communicationRating" name="communicationRating" type="number" min="1" max="5" step="0.1" defaultValue={params.communicationRating || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="reliability">Reliability rating</Label>
          <Input id="reliability" name="reliability" type="number" min="1" max="5" step="0.1" defaultValue={params.reliability || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="minCompleted">Completed assignments</Label>
          <Input id="minCompleted" name="minCompleted" type="number" min="0" defaultValue={params.minCompleted || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="minRepeat">Repeat clinic engagement rate</Label>
          <Input id="minRepeat" name="minRepeat" type="number" min="0" max="100" defaultValue={params.minRepeat || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="minRecommend">Would work with again %</Label>
          <Input id="minRecommend" name="minRecommend" type="number" min="0" max="100" defaultValue={params.minRecommend || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="maxCancel">Maximum cancellation rate</Label>
          <Input id="maxCancel" name="maxCancel" type="number" min="0" max="100" defaultValue={params.maxCancel || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="maxResponse">Maximum response time (hours)</Label>
          <Input id="maxResponse" name="maxResponse" type="number" min="0" defaultValue={params.maxResponse || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="sort">Sort</Label>
          <Select id="sort" name="sort" defaultValue={params.sort || ""} className="mt-1.5">
            <option value="">Recommended</option>
            <option value="rating">Highest rated</option>
            <option value="reviews">Most reviewed</option>
            <option value="completed">Most completed engagements</option>
            <option value="repeat">Highest repeat engagement rate</option>
            <option value="response">Fastest response</option>
            <option value="experience">Most relevant experience</option>
            <option value="price-asc">Lowest price</option>
            <option value="price-desc">Highest price</option>
            <option value="availability">Earliest availability</option>
          </Select>
        </div>
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" name="includeNew" value="1" defaultChecked={params.includeNew === "1"} />
          Include newly registered profiles without established ratings
        </label>
        <div className="md:col-span-3">
          <PreferencePanel role="practitioner" initial={params.priorities} />
        </div>
        <div className="flex items-end gap-2">
          <Button type="submit">Apply filters</Button>
          <Button asChild variant="outline">
            <Link href="/professionals">Clear all filters</Link>
          </Button>
        </div>
      </form>
      </FilterShell>

      {Object.entries(params).some(([key, value]) => value && key !== "compare") ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {Object.entries(params).filter(([key, value]) => value && key !== "compare").map(([key, value]) => {
            const next = clean(params);
            delete next[key];
            return (
              <Link key={key} href={`/professionals?${new URLSearchParams(next).toString()}`} className="rounded-full bg-[#DDF3EE] px-3 py-1 text-xs text-[#087F78]">
                {key}: {value} ×
              </Link>
            );
          })}
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B]">{filtered.length} professionals</p>
        {compare.length > 0 ? (
          <div className="flex flex-wrap items-center gap-3">
            {compare.length >= 3 ? (
              <p className="text-sm text-[#64748B]">Three professionals selected. Remove one to add another.</p>
            ) : null}
            <Button asChild size="sm">
              <Link href={`/professionals/compare?ids=${compare.join(",")}`}>Compare {compare.length}</Link>
            </Button>
          </div>
        ) : null}
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((practitioner) => {
          const selected = compare.includes(practitioner.id);
          const next = selected
            ? compare.filter((id) => id !== practitioner.id)
            : compare.length >= 3
              ? compare
              : [...compare, practitioner.id];
          return (
            <ProfessionalCard
              key={practitioner.id}
              practitioner={practitioner}
              publishedRating={summarizeReputation(reputationFromStore(store), "practitioner", practitioner.id).overall}
              publishedReviewCount={summarizeReputation(reputationFromStore(store), "practitioner", practitioner.id).reviewCount}
              matchNotes={priorities.length > 0 ? matchReasons(priorities, practitionerFacts(practitioner)) : []}
              compared={selected}
              compareHref={
                !selected && compare.length >= 3
                  ? undefined
                  : `/professionals?${new URLSearchParams({ ...clean(params), compare: next.join(",") }).toString()}`
              }
            />
          );
        })}
      </div>
      {priorities.length > 0 ? (
        <ul className="mt-4 space-y-1 text-sm text-[#64748B]">
          {filtered.map((practitioner) => {
            const summary = summarizeReputation(reputationFromStore(store), "practitioner", practitioner.id);
            const reasons = matchReasons(priorities, {
              qualifications: Boolean(params.qualification) || practitioner.verificationStatus === "verified",
              experience: practitioner.procedures.some((item) => item.source === "verified"),
              availability: Boolean(params.date),
              location: Boolean(params.location),
              reputation: (summary.overall || 0) >= 4,
              reliability: (summary.categories.find((item) => item.key === "reliability")?.average || 0) >= 4,
              punctuality: (summary.categories.find((item) => item.key === "punctuality")?.average || 0) >= 4,
              compensation: Boolean(params.maxRate),
            });
            return <li key={practitioner.id}>{practitioner.displayName}: {reasons.join(" ") || "No selected preference matched yet."}</li>;
          })}
        </ul>
      ) : null}
      {filtered.length === 0 ? (
        <p className="mt-10 text-center text-sm text-[#64748B]">No professionals match these filters.</p>
      ) : null}
    </div>
  );
}

function clean(params: Record<string, string | undefined>) {
  return Object.fromEntries(Object.entries(params).filter(([, value]) => Boolean(value))) as Record<string, string>;
}
