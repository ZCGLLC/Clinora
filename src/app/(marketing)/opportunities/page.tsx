import Link from "next/link";
import { OpportunityCard } from "@/components/marketplace/opportunity-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { KARACHI_AREAS } from "@/lib/demo/constants";
import { filterOpportunities } from "@/lib/demo/search";
import { getDemoStore } from "@/lib/demo/store";

export const metadata = { title: "Find Opportunities" };

export default async function OpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const store = await getDemoStore();
  const filtered = filterOpportunities({
    opportunities: store.opportunities,
    clinics: store.clinics,
    params,
  });

  return (
    <div className="container-page py-12 md:py-16">
      <p className="eyebrow">Assignments</p>
      <h1 className="section-heading mt-3">Find work</h1>
      <p className="prose-muted mt-3 max-w-2xl">
        Visiting assignments with location, hours and compensation. Demonstration listings contain no patient information.
      </p>
      <form method="get" className="mt-8 grid gap-3 rounded-2xl border border-[#E5EAE9] bg-white p-4 md:grid-cols-3">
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
            <option>Aesthetic Medicine</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="procedure">Procedure</Label>
          <Input id="procedure" name="procedure" placeholder="Root canal treatment" defaultValue={params.procedure || params.service || ""} className="mt-1.5" />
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
          <Label htmlFor="minExperience">Minimum experience</Label>
          <Input id="minExperience" name="minExperience" type="number" min="0" placeholder="Years" defaultValue={params.minExperience || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="duration">Duration (hours)</Label>
          <Input id="duration" name="duration" type="number" min="1" defaultValue={params.duration || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="minPay">Minimum compensation</Label>
          <Input id="minPay" name="minPay" type="number" min="0" placeholder="PKR" defaultValue={params.minPay || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="maxPay">Maximum compensation</Label>
          <Input id="maxPay" name="maxPay" type="number" min="0" placeholder="PKR" defaultValue={params.maxPay || ""} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="sort">Sort</Label>
          <Select id="sort" name="sort" defaultValue={params.sort || "relevant"} className="mt-1.5">
            <option value="relevant">Most relevant</option>
            <option value="recent">Most recent</option>
            <option value="pay">Highest compensation</option>
            <option value="soonest">Earliest appointment</option>
            <option value="distance">Nearest location</option>
          </Select>
        </div>
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" name="recurring" value="1" defaultChecked={params.recurring === "1"} />
          Recurring
        </label>
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" name="shortNotice" value="1" defaultChecked={params.shortNotice === "1"} />
          Short notice
        </label>
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" name="oneTime" value="1" defaultChecked={params.oneTime === "1"} />
          One-time
        </label>
        <div className="flex items-end gap-2">
          <Button type="submit">Apply filters</Button>
          <Button asChild variant="outline">
            <Link href="/opportunities">Clear all filters</Link>
          </Button>
        </div>
      </form>
      <p className="mt-6 text-sm text-[#64748B]">{filtered.length} opportunities</p>
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        {filtered.map(({ opportunity, clinic }) => (
          <OpportunityCard key={opportunity.id} opportunity={opportunity} clinic={clinic} />
        ))}
      </div>
      {filtered.length === 0 ? (
        <p className="mt-10 text-center text-sm text-[#64748B]">No opportunities match these filters.</p>
      ) : null}
    </div>
  );
}
