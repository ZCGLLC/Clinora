import { OpportunityCard } from "@/components/marketplace/opportunity-card";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { getOpenOpportunities } from "@/lib/demo/queries";

export const metadata = { title: "Find Opportunities" };

export default async function OpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const all = await getOpenOpportunities();
  const specialty = params.specialty || "";
  const filtered = all.filter(({ opportunity }) => {
    if (specialty && specialty !== "Any" && opportunity.specialty !== specialty) return false;
    return true;
  });

  return (
    <div className="container-page py-12 md:py-16">
      <p className="eyebrow">Assignments</p>
      <h1 className="section-heading mt-3">Professional opportunities</h1>
      <p className="prose-muted mt-3 max-w-2xl">
        Clinic-posted visiting assignments and coverage requests. Demonstration listings are fictional and contain no patient information.
      </p>
      <form method="get" className="mt-8 flex flex-wrap gap-3 rounded-2xl border border-[#E5EAE9] bg-white p-4">
        <Select name="specialty" defaultValue={params.specialty || "Any"} className="max-w-xs">
          <option>Any</option>
          <option>Dentistry</option>
          <option>Dermatology</option>
          <option>Aesthetic Medicine</option>
        </Select>
        <Button type="submit">Filter</Button>
      </form>
      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        {filtered.map(({ opportunity, clinic }) => (
          <OpportunityCard key={opportunity.id} opportunity={opportunity} clinic={clinic} />
        ))}
      </div>
    </div>
  );
}
