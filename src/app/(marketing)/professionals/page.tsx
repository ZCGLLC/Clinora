import Link from "next/link";
import { ProfessionalCard } from "@/components/marketplace/professional-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { KARACHI_AREAS } from "@/lib/demo/constants";
import { filterPractitioners } from "@/lib/demo/search";
import { getPublicPractitioners } from "@/lib/demo/queries";

export const metadata = { title: "Find Professionals" };

export default async function ProfessionalsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const all = await getPublicPractitioners();
  const filtered = filterPractitioners(all, params);
  const compare = (params.compare || "").split(",").filter(Boolean).slice(0, 3);

  return (
    <div className="container-page py-12 md:py-16">
      <p className="eyebrow">Professional directory</p>
      <h1 className="section-heading mt-3">Find a specialist</h1>
      <p className="prose-muted mt-3 max-w-2xl">
        Search by specialty, procedure, location and availability. Public profiles never include identity documents.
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
        <div className="flex items-end gap-2">
          <Button type="submit">Apply filters</Button>
          <Button asChild variant="outline">
            <Link href="/professionals">Clear all filters</Link>
          </Button>
        </div>
      </form>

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
      {filtered.length === 0 ? (
        <p className="mt-10 text-center text-sm text-[#64748B]">No professionals match these filters.</p>
      ) : null}
    </div>
  );
}

function clean(params: Record<string, string | undefined>) {
  return Object.fromEntries(Object.entries(params).filter(([, value]) => Boolean(value))) as Record<string, string>;
}
