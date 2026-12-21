import Link from "next/link";
import { ClinicCard } from "@/components/marketplace/clinic-card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { getPublishedClinics } from "@/lib/demo/queries";

export const metadata = { title: "Find Clinics" };

export default async function ClinicsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const all = await getPublishedClinics();
  const city = (params.city || "").toLowerCase();
  const specialty = params.specialty || "";
  const filtered = all.filter(({ clinic }) => {
    if (city && !(clinic.city + clinic.area).toLowerCase().includes(city)) return false;
    if (specialty && specialty !== "Any" && !clinic.specialties.includes(specialty as never)) return false;
    return true;
  });

  return (
    <div className="container-page py-12 md:py-16">
      <div className="max-w-2xl">
        <p className="eyebrow">Marketplace</p>
        <h1 className="section-heading mt-3">Find clinics</h1>
        <p className="prose-muted mt-3">
          Book equipped clinical space across Karachi. Listings marked as demonstration data are fictional.
        </p>
      </div>

      <form method="get" className="mt-8 grid gap-3 rounded-2xl border border-[#E5EAE9] bg-white p-4 md:grid-cols-[1.2fr_1fr_1fr_auto]">
        <Input name="city" placeholder="City or area" defaultValue={params.city || "Karachi"} />
        <Select name="specialty" defaultValue={params.specialty || "Any"}>
          <option>Any</option>
          <option>Dentistry</option>
          <option>Dermatology</option>
          <option>Aesthetic Medicine</option>
        </Select>
        <Select name="sort" defaultValue="featured">
          <option value="featured">Featured</option>
          <option value="price">Price</option>
        </Select>
        <Button type="submit">Filter</Button>
      </form>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map(({ clinic, resource }) => (
          <ClinicCard key={clinic.id} clinic={clinic} resource={resource} />
        ))}
      </div>
      {filtered.length === 0 ? (
        <p className="mt-10 text-center text-sm text-[#64748B]">No clinics match these filters.</p>
      ) : null}
      <p className="mt-8 text-center text-sm text-[#64748B]">
        Looking for professionals instead? <Link className="text-[#087F78] hover:underline" href="/professionals">Browse the directory</Link>
      </p>
    </div>
  );
}
