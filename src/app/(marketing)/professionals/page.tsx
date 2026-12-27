import Link from "@/components/ui/link";
import { redirect } from "next/navigation";
import { ProfessionalCard } from "@/components/marketplace/professional-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multi-select";
import { LocationMultiSelect } from "@/components/marketplace/location-multi-select";
import { AdvancedFilters } from "@/components/marketplace/advanced-filters";
import { filterPractitioners } from "@/lib/demo/search";
import { getPublicPractitioners } from "@/lib/demo/queries";
import { getDemoStore } from "@/lib/demo/store";
import { matchReasons, practitionerMatchesReputation, rankByPreference, sortByReputation } from "@/lib/reputation/search";
import { marketplaceMetrics } from "@/lib/marketplace/metrics";
import { reputationFromStore } from "@/lib/reputation/dataset";
import { PreferencePanel } from "@/components/marketplace/preference-panel";
import { FilterShell } from "@/components/marketplace/filter-shell";
import {
  compareSelectionHref,
  hrefWithParams,
  normalizeSearchParams,
  parseCompareIds,
  searchParamsNeedCanonicalization,
  withoutSearchKeys,
  type RawSearchParams,
} from "@/lib/search-params";

export const metadata = {
  title: "Find Professionals",
  description: "Search fictional demonstration practitioner profiles by specialty, procedure, location and availability.",
};

const FILTER_LABELS: Record<string, string> = {
  location: "Location",
  city: "City",
  specialty: "Specialty",
  procedure: "Procedure",
  service: "Procedure",
  date: "Available date",
  start: "Start time",
  end: "End time",
  minRate: "Minimum compensation",
  maxRate: "Maximum compensation",
  minRating: "Minimum overall rating",
  qualification: "Qualifications",
  minExperience: "Relevant experience",
  language: "Languages",
  verifiedExperience: "Procedural experience",
  verified: "Verification status",
  punctuality: "Punctuality",
  reliability: "Reliability",
  communicationRating: "Communication",
  professionalism: "Professionalism",
  minReviews: "Review count",
  minCompleted: "Completed engagements",
  minRepeat: "Repeat clinic engagement rate",
  minRecommend: "Recommendation percentage",
  maxResponse: "Response time",
  maxCancel: "Cancellation rate",
  subspecialty: "Subspecialty",
  travel: "Travel radius",
  includeNew: "Include new profiles",
  priorities: "Priorities",
  sort: "Sort",
};

export default async function ProfessionalsPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const raw = await searchParams;
  const params = normalizeSearchParams(raw);
  if (searchParamsNeedCanonicalization(raw, params)) {
    redirect(hrefWithParams("/professionals", params));
  }
  const store = await getDemoStore();
  const all = await getPublicPractitioners();
  const priorities = (params.priorities || "").split(",").filter(Boolean);
  const sorted = sortByReputation(
    filterPractitioners(all, params).filter((practitioner) => practitionerMatchesReputation(store, practitioner, params)),
    params.sort,
    (practitioner) => {
      const summary = marketplaceMetrics(reputationFromStore(store), "practitioner", practitioner.id);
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
    const summary = marketplaceMetrics(reputationFromStore(store), "practitioner", practitioner.id);
    return {
      qualifications: practitioner.verificationStatus === "verified",
      experience: practitioner.procedures.some((item) => item.source === "verified"),
      availability: Object.values(practitioner.availability).some((slots) => slots.length > 0),
      location: Boolean(params.location) && (params.location || "").split(",").some((item) => practitioner.preferredLocations.includes(item.trim()) || practitioner.city === item.trim()),
      reputation: (summary.overall || 0) >= 4,
      reliability: (summary.categories.find((item) => item.key === "reliability")?.average || 0) >= 4,
      punctuality: (summary.categories.find((item) => item.key === "punctuality")?.average || 0) >= 4,
      compensation: Boolean(params.maxRate) && (practitioner.hourlyRateExpectation || 0) <= Number(params.maxRate),
    };
  }
  const filtered = !params.sort && priorities.length > 0
    ? rankByPreference(sorted, (practitioner) => matchReasons(priorities, practitionerFacts(practitioner)).length)
    : sorted;
  const compare = parseCompareIds(params.compare);
  const active = Object.entries(params).filter(([key, value]) => value && key !== "compare" && key !== "sort");

  return (
    <div className="container-page py-12 md:py-16">
      <p className="eyebrow">Professional directory</p>
      <h1 className="section-heading mt-3">Find A Specialist</h1>
      <p className="prose-muted mt-3 max-w-2xl">
        Search by specialty, procedure, location and availability. Public profiles never include identity documents. Demonstration profiles are fictional.
      </p>
      <FilterShell resultCount={filtered.length}>
      <form method="get" className="grid gap-3 rounded-2xl border border-[#E5EAE9] bg-white p-4 md:grid-cols-3">
        <div>
          <Label htmlFor="location">Location</Label>
          <LocationMultiSelect id="location" name="location" defaultValue={params.location || params.city || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="specialty">Specialty</Label>
          <MultiSelect id="specialty" name="specialty" defaultValue={params.specialty || ""} options={["Dentistry", "Dermatology", "Aesthetic Medicine"]} placeholder="Any specialty" className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="procedure">Procedure</Label>
          <Input id="procedure" name="procedure" placeholder="Root canal treatment" defaultValue={params.procedure || params.service || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="date">Availability date</Label>
          <Input id="date" name="date" type="date" defaultValue={params.date || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="minRate">Minimum compensation</Label>
          <Input id="minRate" name="minRate" type="number" min="0" placeholder="PKR" defaultValue={params.minRate || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="maxRate">Maximum compensation</Label>
          <Input id="maxRate" name="maxRate" type="number" min="0" placeholder="PKR" defaultValue={params.maxRate || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="minRating">Minimum overall rating</Label>
          <Input id="minRating" name="minRating" type="number" min="1" max="5" step="0.1" defaultValue={params.minRating || ""} className="mt-1.5" />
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
        <AdvancedFilters>
        <div>
          <Label htmlFor="subspecialty">Subspecialty</Label>
          <Input id="subspecialty" name="subspecialty" defaultValue={params.subspecialty || ""} className="mt-1.5" placeholder="Endodontics" />
        </div>
        <div>
          <Label htmlFor="qualification">Qualifications</Label>
          <Input id="qualification" name="qualification" defaultValue={params.qualification || ""} className="mt-1.5" placeholder="BDS, MDS, FCPS" />
        </div>
        <div>
          <Label htmlFor="minExperience">Relevant experience</Label>
          <Input id="minExperience" name="minExperience" type="number" min="0" placeholder="Years" defaultValue={params.minExperience || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="language">Languages</Label>
          <MultiSelect id="language" name="language" defaultValue={params.language || ""} options={["English", "Urdu", "Sindhi", "Punjabi", "Pashto", "Balochi"]} placeholder="Any language" className="mt-1.5" />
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
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" name="verifiedExperience" value="1" defaultChecked={params.verifiedExperience === "1"} />
          Verified procedural experience
        </label>
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" name="verified" value="1" defaultChecked={params.verified === "1"} />
          Verified professionals
        </label>
        <div>
          <Label htmlFor="minReviews">Review count</Label>
          <Input id="minReviews" name="minReviews" type="number" min="0" defaultValue={params.minReviews || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="professionalism">Professionalism</Label>
          <Input id="professionalism" name="professionalism" type="number" min="1" max="5" step="0.1" defaultValue={params.professionalism || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="punctuality">Punctuality</Label>
          <Input id="punctuality" name="punctuality" type="number" min="1" max="5" step="0.1" defaultValue={params.punctuality || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="communicationRating">Communication</Label>
          <Input id="communicationRating" name="communicationRating" type="number" min="1" max="5" step="0.1" defaultValue={params.communicationRating || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="reliability">Reliability</Label>
          <Input id="reliability" name="reliability" type="number" min="1" max="5" step="0.1" defaultValue={params.reliability || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="minCompleted">Completed engagements</Label>
          <Input id="minCompleted" name="minCompleted" type="number" min="0" defaultValue={params.minCompleted || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="minRepeat">Repeat clinic engagement rate</Label>
          <Input id="minRepeat" name="minRepeat" type="number" min="0" max="100" defaultValue={params.minRepeat || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="minRecommend">Recommendation percentage</Label>
          <Input id="minRecommend" name="minRecommend" type="number" min="0" max="100" defaultValue={params.minRecommend || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="maxCancel">Cancellation rate</Label>
          <Input id="maxCancel" name="maxCancel" type="number" min="0" max="100" defaultValue={params.maxCancel || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="maxResponse">Response time (hours)</Label>
          <Input id="maxResponse" name="maxResponse" type="number" min="0" defaultValue={params.maxResponse || ""} className="mt-1.5" />
        </div>
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" name="includeNew" value="1" defaultChecked={params.includeNew === "1"} />
          Include newly registered profiles without established ratings
        </label>
        <div className="md:col-span-3">
          <PreferencePanel role="practitioner" initial={params.priorities} />
        </div>
        </AdvancedFilters>
        {compare.length > 0 ? <input type="hidden" name="compare" value={compare.join(",")} /> : null}
        <div className="flex items-end gap-2">
          <Button type="submit">Apply filters</Button>
          <Button asChild variant="outline">
            <Link href="/professionals">Clear all filters</Link>
          </Button>
        </div>
      </form>
      </FilterShell>

      {active.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {active.map(([key, value]) => (
            <Link key={key} href={hrefWithParams("/professionals", withoutSearchKeys(params, [key]))} className="rounded-full bg-[#DDF3EE] px-3 py-1 text-xs text-[#087F78]">
              {FILTER_LABELS[key] || key}: {value} ×
            </Link>
          ))}
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B]">{filtered.length} {filtered.length === 1 ? "professional" : "professionals"}</p>
        {compare.length > 0 ? (
          <div className="flex flex-wrap items-center gap-3">
            {compare.length >= 3 ? (
              <p className="text-sm text-[#64748B]">Three professionals selected. Remove one to add another.</p>
            ) : null}
            <Button asChild size="sm">
              <Link href={`/professionals/compare?ids=${compare.join(",")}`}>Compare {compare.length}</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href={compareSelectionHref("/professionals", params, [])}>Clear comparison</Link>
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
          const summary = marketplaceMetrics(reputationFromStore(store), "practitioner", practitioner.id);
          return (
            <ProfessionalCard
              key={practitioner.id}
              practitioner={practitioner}
              publishedRating={summary.overall}
              publishedReviewCount={summary.reviewCount}
              completedEngagements={summary.completedEngagements}
              matchNotes={priorities.length > 0 ? matchReasons(priorities, practitionerFacts(practitioner)) : []}
              compared={selected}
              compareHref={
                !selected && compare.length >= 3
                  ? undefined
                  : compareSelectionHref("/professionals", params, next)
              }
            />
          );
        })}
      </div>
      {filtered.length === 0 ? (
        <div className="mt-10 text-center">
          <p className="text-sm text-[#64748B]">No professionals match these filters.</p>
          <Link href="/professionals" className="mt-3 inline-block text-sm text-[#087F78]">Clear filters</Link>
        </div>
      ) : null}
    </div>
  );
}
