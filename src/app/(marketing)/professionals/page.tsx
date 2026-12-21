import { ProfessionalCard } from "@/components/marketplace/professional-card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { getPublicPractitioners } from "@/lib/demo/queries";

export const metadata = { title: "Find Professionals" };

export default async function ProfessionalsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const all = await getPublicPractitioners();
  const specialty = params.specialty || "";
  const city = (params.city || "").toLowerCase();
  const filtered = all.filter((p) => {
    if (specialty && specialty !== "Any" && p.primarySpecialty !== specialty) return false;
    if (city && !p.preferredLocations.join(" ").toLowerCase().includes(city) && !p.city.toLowerCase().includes(city)) return false;
    return true;
  });

  return (
    <div className="container-page py-12 md:py-16">
      <p className="eyebrow">Directory</p>
      <h1 className="section-heading mt-3">Find professionals</h1>
      <p className="prose-muted mt-3 max-w-2xl">
        Only approved profiles with consent appear publicly. Private credentials are never shown here.
      </p>
      <form method="get" className="mt-8 grid gap-3 rounded-2xl border border-[#E5EAE9] bg-white p-4 md:grid-cols-[1fr_1fr_auto]">
        <Input name="city" placeholder="Preferred location" defaultValue={params.city || ""} />
        <Select name="specialty" defaultValue={params.specialty || "Any"}>
          <option>Any</option>
          <option>Dentistry</option>
          <option>Dermatology</option>
        </Select>
        <Button type="submit">Filter</Button>
      </form>
      <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((practitioner) => (
          <ProfessionalCard key={practitioner.id} practitioner={practitioner} />
        ))}
      </div>
    </div>
  );
}
