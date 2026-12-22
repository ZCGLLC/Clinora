import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { formatPKR } from "@/lib/utils";
import { getDemoStore } from "@/lib/demo/store";

export const metadata = { title: "Compare professionals" };

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const { ids } = await searchParams;
  const selected = (ids || "").split(",").filter(Boolean).slice(0, 3);
  const store = await getDemoStore();
  const professionals = selected
    .map((id) => store.practitioners.find((item) => item.id === id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item && item.verificationStatus === "verified" && item.publicConsent));

  return (
    <div className="container-page py-12">
      <Breadcrumbs items={[{ href: "/professionals", label: "Find Professionals" }, { label: "Compare" }]} />
      <h1 className="section-heading">Compare professionals</h1>
      <p className="prose-muted mt-3 max-w-2xl">
        Side-by-side comparison of qualifications, procedures, availability and compensation. This does not rank clinical competence.
      </p>
      {professionals.length === 0 ? (
        <p className="mt-8 text-sm text-[#64748B]">Select up to three professionals from the directory.</p>
      ) : (
        <div className="mt-8 overflow-x-auto">
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="border-b border-[#E5EAE9] p-3 text-left"> </th>
                {professionals.map((item) => (
                  <th key={item.id} className="border-b border-[#E5EAE9] p-3 text-left">
                    <Link href={`/professionals/${item.id}`} className="text-[#087F78] hover:underline">
                      {item.displayName}
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                ["Qualifications", (p: (typeof professionals)[number]) => p.education],
                ["Procedures", (p: (typeof professionals)[number]) => p.procedures.map((proc) => `${proc.name} (${proc.source === "verified" ? "Verified" : "Self-reported"})`).join("; ")],
                ["Availability", (p: (typeof professionals)[number]) => Object.entries(p.availability).filter(([, slots]) => slots.length).map(([day]) => day.charAt(0).toUpperCase() + day.slice(1)).join(", ")],
                ["Compensation", (p: (typeof professionals)[number]) => p.hourlyRateExpectation ? `${formatPKR(p.hourlyRateExpectation)}/hr` : "On request"],
                ["Location", (p: (typeof professionals)[number]) => p.preferredLocations.join(", ")],
                ["Verified credentials", (p: (typeof professionals)[number]) => p.verificationChecks?.registration || p.verificationStatus],
                ["Completed assignments", (p: (typeof professionals)[number]) => String(p.completedAssignments || 0)],
                ["Feedback", (p: (typeof professionals)[number]) => p.rating ? `${p.rating.toFixed(1)} (${p.reviewCount})` : "No published feedback"],
              ].map(([label, render]) => (
                <tr key={String(label)}>
                  <td className="border-b border-[#E5EAE9] p-3 font-medium text-[#102A36]">{label as string}</td>
                  {professionals.map((item) => (
                    <td key={item.id} className="border-b border-[#E5EAE9] p-3 text-[#64748B]">
                      {(render as (p: (typeof professionals)[number]) => string)(item)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
