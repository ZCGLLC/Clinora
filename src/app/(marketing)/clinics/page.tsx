import Link from "next/link";
import { ClinicResults } from "@/components/marketplace/clinic-results";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { CLINICAL_AMENITIES, KARACHI_AREAS } from "@/lib/demo/constants";
import { filterClinics } from "@/lib/demo/search";
import { getDemoStore } from "@/lib/demo/store";

export const metadata = { title: "Find Clinics" };

export default async function ClinicsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const store = await getDemoStore();
  const filtered = filterClinics({
    clinics: store.clinics,
    resources: store.resources,
    bookings: store.bookings,
    params,
  });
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
  };

  return (
    <div className="container-page py-12 md:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">Clinic marketplace</p>
        <h1 className="section-heading mt-3">Rent a clinic</h1>
        <p className="prose-muted mt-3">
          Compare equipped chairs and treatment rooms across Karachi. Demonstration listings are fictional.
        </p>
      </div>

      <form method="get" className="mt-8 grid gap-3 rounded-2xl border border-[#E5EAE9] bg-white p-4 md:grid-cols-3 xl:grid-cols-4">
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
        <div>
          <Label htmlFor="sort">Sort</Label>
          <Select id="sort" name="sort" defaultValue={params.sort || "recommended"} className="mt-1.5">
            <option value="recommended">Recommended</option>
            <option value="price-asc">Lowest price</option>
            <option value="price-desc">Highest price</option>
            <option value="rating">Highest rated</option>
            <option value="availability">Earliest availability</option>
            <option value="distance">Distance</option>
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
        <div className="flex items-end gap-2 md:col-span-2">
          <Button type="submit">Apply filters</Button>
          <Button asChild variant="outline">
            <Link href="/clinics">Clear all filters</Link>
          </Button>
        </div>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#64748B]">{filtered.length} clinics</p>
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
            <span key={key} className="rounded-full bg-[#DDF3EE] px-3 py-1 text-xs text-[#087F78]">
              {filterLabels[key] || key}: {key === "date" && value ? formatChipDate(value) : value}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-8">
        <ClinicResults
          rows={filtered.map((row) => ({
            clinic: row.clinic,
            resources: row.resources,
            resource: [...row.resources].sort((a, b) => a.hourlyPrice - b.hourlyPrice)[0],
          }))}
          view={params.view}
          date={params.date}
        />
      </div>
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
