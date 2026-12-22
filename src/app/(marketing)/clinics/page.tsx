import Link from "next/link";
import { ClinicResults } from "@/components/marketplace/clinic-results";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { CLINICAL_AMENITIES, KARACHI_AREAS } from "@/lib/demo/constants";
import { filterClinics } from "@/lib/demo/search";
import { clinicMatchesReputation, matchReasons, rankByPreference, sortByReputation } from "@/lib/reputation/search";
import { summarizeReputation } from "@/lib/reputation/engine";
import { reputationFromStore } from "@/lib/reputation/dataset";
import { PreferencePanel } from "@/components/marketplace/preference-panel";
import { FilterShell } from "@/components/marketplace/filter-shell";
import { getDemoStore } from "@/lib/demo/store";

export const metadata = { title: "Find Clinics" };

export default async function ClinicsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const store = await getDemoStore();
  const reputationFiltered = filterClinics({
    clinics: store.clinics,
    resources: store.resources,
    bookings: store.bookings,
    params,
  }).filter((row) => clinicMatchesReputation(store, row.clinic, params));
  const priorities = (params.priorities || "").split(",").filter(Boolean);
  const sorted = sortByReputation(reputationFiltered, params.sort, (row) => {
    const summary = summarizeReputation(reputationFromStore(store), "clinic", row.clinic.id);
    return {
      rating: summary.overall,
      reviews: summary.reviewCount,
      completed: summary.completedEngagements,
      repeat: summary.repeatRate,
      response: summary.responseHours,
      price: row.startingPrice,
      availability: row.nextAvailable ? 1 : 0,
    };
  });
  const filtered = !params.sort && priorities.length > 0
    ? rankByPreference(sorted, (row) => {
        const summary = summarizeReputation(reputationFromStore(store), "clinic", row.clinic.id);
        return matchReasons(priorities, {
          location: Boolean(params.location) && row.clinic.area === params.location,
          price: Boolean(params.maxPrice) && row.startingPrice <= Number(params.maxPrice),
          equipment: Boolean(params.equipment) && row.resources.some((resource) => resource.equipment.includes(params.equipment || "")),
          cleanliness: (summary.categories.find((item) => item.key === "cleanliness")?.average || 0) >= 4,
          staff: (summary.categories.find((item) => item.key === "staff")?.average || 0) >= 4,
          availability: row.resources.some((resource) => resource.available),
          reputation: (summary.overall || 0) >= 4,
          repeat: (summary.repeatRate || 0) >= 50,
        }).length;
      })
    : sorted;
  const compare = (params.compare || "").split(",").filter(Boolean).slice(0, 3);
  const active = Object.entries(params).filter(
    ([key, value]) => value && value !== "Any" && value !== "Karachi" && key !== "view" && key !== "sort",
  );
  const filterLabels: Record<string, string> = {
    city: "City",
    location: "Neighbourhood",
    specialty: "Specialty",
    date: "Date",
    start: "Start",
    end: "End",
    duration: "Duration",
    minPrice: "Minimum price",
    maxPrice: "Maximum price",
    equipment: "Equipment",
    staff: "Staff",
    bookingMode: "Booking type",
    facility: "Facility",
    verified: "Verified",
    parking: "Parking",
    service: "Space type",
    minRating: "Minimum rating",
    minReviews: "Minimum reviews",
    cleanliness: "Cleanliness",
    equipmentRating: "Equipment rating",
    staffRating: "Staff rating",
    communicationRating: "Communication rating",
    valueRating: "Value rating",
    minRepeat: "Returning practitioner rate",
    minRecommend: "Would work here again",
    minAccept: "Acceptance rate",
    maxCancel: "Maximum cancellation",
    maxResponse: "Response time",
    includeNew: "Include new profiles",
    priorities: "Priorities",
    compare: "Comparison",
  };

  function withoutFilter(key: string) {
    const next = clean(params);
    delete next[key];
    return `/clinics?${new URLSearchParams(next).toString()}`;
  }

  return (
    <div className="container-page py-12 md:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">Clinic marketplace</p>
        <h1 className="section-heading mt-3">Rent a clinic</h1>
        <p className="prose-muted mt-3">
          Compare equipped chairs and treatment rooms across Karachi. Demonstration listings are fictional.
        </p>
      </div>

      <FilterShell resultCount={filtered.length}>
      <form method="get" className="grid gap-3 rounded-2xl border border-[#E5EAE9] bg-white p-4 md:grid-cols-3 xl:grid-cols-4">
        <div>
          <Label htmlFor="city">City</Label>
          <Select id="city" name="city" defaultValue={params.city || "Karachi"} className="mt-1.5">
            <option>Karachi</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="location">Neighbourhood</Label>
          <Select id="location" name="location" defaultValue={params.location && params.location !== "Karachi" ? params.location : ""} className="mt-1.5">
            <option value="">Any neighbourhood</option>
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
            <option>Aesthetic Medicine</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="date">Date</Label>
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
          <Label htmlFor="duration">Duration (hours)</Label>
          <Input id="duration" name="duration" type="number" min="1" defaultValue={params.duration || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="minPrice">Minimum price</Label>
          <Input id="minPrice" name="minPrice" type="number" min="0" placeholder="PKR" defaultValue={params.minPrice || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="maxPrice">Maximum price</Label>
          <Input id="maxPrice" name="maxPrice" type="number" min="0" placeholder="PKR" defaultValue={params.maxPrice || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="equipment">Equipment</Label>
          <Select id="equipment" name="equipment" defaultValue={params.equipment || ""} className="mt-1.5">
            <option value="">Any</option>
            {CLINICAL_AMENITIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="staff">Supporting staff</Label>
          <Select id="staff" name="staff" defaultValue={params.staff || ""} className="mt-1.5">
            <option value="">Any</option>
            <option>Dental assistant</option>
            <option>Clinic nurse</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="facility">Facility</Label>
          <Select id="facility" name="facility" defaultValue={params.facility || ""} className="mt-1.5">
            <option value="">Any</option>
            {CLINICAL_AMENITIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="bookingMode">Booking type</Label>
          <Select id="bookingMode" name="bookingMode" defaultValue={params.bookingMode || ""} className="mt-1.5">
            <option value="">Any</option>
            <option value="instant">Instant</option>
            <option value="approval">Approval required</option>
          </Select>
        </div>
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" name="verified" value="1" defaultChecked={params.verified === "1"} />
          Verified clinics
        </label>
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" name="parking" value="1" defaultChecked={params.parking === "1"} />
          Parking
        </label>
        <input type="hidden" name="view" value={params.view || "list"} />
        {params.service ? <input type="hidden" name="service" value={params.service} /> : null}
        <div>
          <Label htmlFor="minRating">Minimum overall rating</Label>
          <Select id="minRating" name="minRating" defaultValue={params.minRating || ""} className="mt-1.5">
            <option value="">Any rating</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
            <option value="4.5">4.5+</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="minReviews">Minimum review count</Label>
          <Input id="minReviews" name="minReviews" type="number" min="0" defaultValue={params.minReviews || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="cleanliness">Cleanliness rating</Label>
          <Input id="cleanliness" name="cleanliness" type="number" min="1" max="5" step="0.1" defaultValue={params.cleanliness || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="equipmentRating">Equipment quality rating</Label>
          <Input id="equipmentRating" name="equipmentRating" type="number" min="1" max="5" step="0.1" defaultValue={params.equipmentRating || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="staffRating">Staff professionalism rating</Label>
          <Input id="staffRating" name="staffRating" type="number" min="1" max="5" step="0.1" defaultValue={params.staffRating || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="communicationRating">Communication rating</Label>
          <Input id="communicationRating" name="communicationRating" type="number" min="1" max="5" step="0.1" defaultValue={params.communicationRating || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="valueRating">Value for money rating</Label>
          <Input id="valueRating" name="valueRating" type="number" min="1" max="5" step="0.1" defaultValue={params.valueRating || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="minRepeat">Returning practitioner rate</Label>
          <Input id="minRepeat" name="minRepeat" type="number" min="0" max="100" defaultValue={params.minRepeat || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="minRecommend">Would work here again %</Label>
          <Input id="minRecommend" name="minRecommend" type="number" min="0" max="100" defaultValue={params.minRecommend || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="minAccept">Booking acceptance rate</Label>
          <Input id="minAccept" name="minAccept" type="number" min="0" max="100" defaultValue={params.minAccept || ""} className="mt-1.5" />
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
            <option value="price-asc">Lowest price</option>
            <option value="price-desc">Highest price</option>
            <option value="availability">Earliest availability</option>
          </Select>
        </div>
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" name="includeNew" value="1" defaultChecked={params.includeNew === "1"} />
          Include newly registered clinics without established ratings
        </label>
        <div className="md:col-span-3 xl:col-span-4">
          <PreferencePanel role="clinic" initial={params.priorities} />
        </div>
        <div className="flex items-end gap-2 md:col-span-2">
          <Button type="submit">Apply filters</Button>
          <Button asChild variant="outline">
            <Link href="/clinics">Clear all filters</Link>
          </Button>
        </div>
      </form>
      </FilterShell>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B]">{filtered.length} {filtered.length === 1 ? "clinic" : "clinics"}</p>
        {compare.length > 0 ? (
          <Button asChild size="sm">
            <Link href={`/clinics/compare?ids=${compare.join(",")}`}>Compare {compare.length}</Link>
          </Button>
        ) : null}
        <div className="flex gap-2">
          <Button asChild variant={params.view === "map" ? "outline" : "default"} size="sm">
            <Link href={`/clinics?${new URLSearchParams({ ...clean(params), view: "list" }).toString()}`}>List</Link>
          </Button>
          <Button asChild variant={params.view === "map" ? "default" : "outline"} size="sm">
            <Link href={`/clinics?${new URLSearchParams({ ...clean(params), view: "map" }).toString()}`}>Map</Link>
          </Button>
        </div>
      </div>

      {active.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {active.map(([key, value]) => (
            <Link key={key} href={withoutFilter(key)} className="rounded-full bg-[#DDF3EE] px-3 py-1 text-xs text-[#087F78]">
              {filterLabels[key] || key}: {key === "date" && value ? formatChipDate(value) : value} ×
            </Link>
          ))}
        </div>
      ) : null}

      <div className="mt-8">
        <ClinicResults
          rows={filtered.map((row) => {
            const summary = summarizeReputation(reputationFromStore(store), "clinic", row.clinic.id);
            return {
              clinic: row.clinic,
              resources: row.resources,
              resource: [...row.resources].sort((a, b) => a.hourlyPrice - b.hourlyPrice)[0],
              publishedRating: summary.overall,
              publishedReviewCount: summary.reviewCount,
              matchNotes: priorities.length > 0 ? matchReasons(priorities, {
                location: Boolean(params.location) && row.clinic.area === params.location,
                price: Boolean(params.maxPrice) && row.startingPrice <= Number(params.maxPrice),
                equipment: Boolean(params.equipment) && row.resources.some((resource) => resource.equipment.includes(params.equipment || "")),
                cleanliness: (summary.categories.find((item) => item.key === "cleanliness")?.average || 0) >= 4,
                staff: (summary.categories.find((item) => item.key === "staff")?.average || 0) >= 4,
                availability: row.resources.some((resource) => resource.available),
                reputation: (summary.overall || 0) >= 4,
                repeat: (summary.repeatRate || 0) >= 50,
              }) : [],
            };
          })}
          view={params.view}
          date={params.date}
          compare={compare}
          compareBase={`/clinics?${new URLSearchParams(clean(params)).toString()}`}
        />
      </div>
      {priorities.length > 0 ? (
        <ul className="mt-4 space-y-1 text-sm text-[#64748B]">
          {filtered.map((row) => {
            const summary = summarizeReputation(reputationFromStore(store), "clinic", row.clinic.id);
            const reasons = matchReasons(priorities, {
              location: Boolean(params.location),
              price: Boolean(params.maxPrice),
              equipment: Boolean(params.equipment),
              cleanliness: (summary.categories.find((item) => item.key === "cleanliness")?.average || 0) >= 4,
              staff: (summary.categories.find((item) => item.key === "staff")?.average || 0) >= 4,
              availability: Boolean(params.date),
              reputation: (summary.overall || 0) >= 4,
              repeat: (summary.repeatRate || 0) >= 50,
            });
            return <li key={row.clinic.id}>{row.clinic.name}: {reasons.join(" ") || "No selected preference matched yet."}</li>;
          })}
        </ul>
      ) : null}
      {filtered.length === 0 ? (
        <p className="mt-10 text-center text-sm text-[#64748B]">No clinics match these filters.</p>
      ) : null}
    </div>
  );
}

function formatChipDate(value: string) {
  const date = new Date(`${value}T12:00:00+05:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" }).format(date);
}

function clean(params: Record<string, string | undefined>) {
  return Object.fromEntries(Object.entries(params).filter(([, value]) => Boolean(value))) as Record<string, string>;
}
