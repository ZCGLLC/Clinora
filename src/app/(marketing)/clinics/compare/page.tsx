import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { summarizeReputation } from "@/lib/reputation/engine";
import { reputationFromStore } from "@/lib/reputation/dataset";
import { lowestStartingPrice } from "@/lib/demo/pricing";
import { getDemoStore } from "@/lib/demo/store";
import { formatPKR } from "@/lib/utils";

export const metadata = { title: "Compare clinics" };

export default async function CompareClinicsPage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const { ids } = await searchParams;
  const selected = (ids || "").split(",").filter(Boolean).slice(0, 3);
  const store = await getDemoStore();
  const clinics = selected
    .map((id) => store.clinics.find((clinic) => clinic.id === id || clinic.slug === id))
    .filter((clinic): clinic is NonNullable<typeof clinic> => Boolean(clinic));

  const rows = clinics.map((clinic) => {
    const resources = store.resources.filter((resource) => resource.clinicId === clinic.id);
    const summary = summarizeReputation(reputationFromStore(store), "clinic", clinic.id);
    return { clinic, resources, summary, price: lowestStartingPrice(resources) };
  });

  const fields: [string, (row: (typeof rows)[number]) => string][] = [
    ["Location", (row) => `${row.clinic.area}, ${row.clinic.city}`],
    ["Rental rate", (row) => `${formatPKR(row.price)}/hr`],
    ["Equipment", (row) => [...new Set(row.resources.flatMap((resource) => resource.equipment))].slice(0, 4).join(", ") || "Not listed"],
    ["Staff availability", (row) => [...new Set(row.resources.flatMap((resource) => resource.supportingStaff))].slice(0, 3).join(", ") || "Not listed"],
    ["Facilities", (row) => (row.clinic.facilities || row.clinic.amenities).slice(0, 4).join(", ")],
    ["Operating hours", (row) => Object.entries(row.clinic.operatingHours).slice(0, 2).map(([day, hours]) => `${day}: ${hours}`).join("; ")],
    ["Booking policy", (row) => row.clinic.cancellationPolicy],
    ["Overall rating", (row) => (row.summary.overall === null ? "No published rating yet" : row.summary.overall.toFixed(1))],
    ["Review count", (row) => String(row.summary.reviewCount)],
    ["Hygiene rating", (row) => row.summary.categories.find((item) => item.key === "cleanliness")?.average?.toFixed(1) || "Not enough data yet"],
    ["Equipment rating", (row) => row.summary.categories.find((item) => item.key === "equipment")?.average?.toFixed(1) || "Not enough data yet"],
    ["Returning practitioner rate", (row) => (row.summary.repeatRate === null ? "Not enough data yet" : `${row.summary.repeatRate}%`)],
    ["Recommendation", (row) => (row.summary.recommendationPercent === null ? "Not enough data yet" : `${row.summary.recommendationPercent}%`)],
    ["Cancellation rate", (row) => (row.summary.cancellationRate === null ? "Not enough data yet" : `${row.summary.cancellationRate}%`)],
  ];

  return (
    <div className="container-page py-12">
      <Breadcrumbs items={[{ href: "/clinics", label: "Find Clinics" }, { label: "Compare" }]} />
      <h1 className="section-heading">Compare Clinics</h1>
      <p className="prose-muted mt-3 max-w-2xl">Side-by-side demonstration comparison. Differences are highlighted and do not declare one clinic clinically superior.</p>
      {rows.length === 0 ? (
        <p className="mt-8 text-sm text-[#64748B]">Select up to three clinics from the marketplace.</p>
      ) : (
        <div className="mt-8 overflow-x-auto">
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="border-b border-[#E5EAE9] p-3 text-left"> </th>
                {rows.map((row) => (
                  <th key={row.clinic.id} className="border-b border-[#E5EAE9] p-3 text-left">
                    <Link href={`/clinics/${row.clinic.slug}`} className="text-[#087F78] hover:underline">{row.clinic.name}</Link>
                    <div className="mt-2 flex flex-col gap-1">
                      <Link href={`/clinics/${row.clinic.slug}#reviews`} className="text-xs text-[#64748B]">View reviews</Link>
                      <Link href={`/clinics/compare?ids=${selected.filter((id) => id !== row.clinic.id && id !== row.clinic.slug).join(",")}`} className="text-xs text-[#64748B]">Remove</Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fields.map(([label, read]) => {
                const values = rows.map(read);
                const differs = new Set(values).size > 1;
                return (
                  <tr key={label} className={differs ? "bg-[#F3F6F5]" : undefined}>
                    <th className="border-b border-[#E5EAE9] p-3 text-left font-medium">{label}</th>
                    {values.map((value, index) => (
                      <td key={`${label}-${rows[index].clinic.id}`} className="border-b border-[#E5EAE9] p-3 align-top">{value}</td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <Link href="/clinics" className="mt-4 inline-block text-sm text-[#087F78]">Clear comparison</Link>
        </div>
      )}
    </div>
  );
}
