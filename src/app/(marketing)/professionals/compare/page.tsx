import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { formatPKR } from "@/lib/utils";
import { getDemoStore } from "@/lib/demo/store";
import { summarizeReputation } from "@/lib/reputation/engine";
import { reputationFromStore } from "@/lib/reputation/dataset";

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
                    <div className="mt-2 flex flex-col gap-1">
                      <Link href={`/professionals/${item.id}#reviews`} className="text-xs text-[#64748B]">View reviews</Link>
                      <Link href={`/professionals/compare?ids=${selected.filter((id) => id !== item.id).join(",")}`} className="text-xs text-[#64748B]">Remove</Link>
                    </div>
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
                ["Specialty", (p: (typeof professionals)[number]) => p.primarySpecialty],
                ["Verification status", (p: (typeof professionals)[number]) => p.verificationStatus],
                ["Relevant experience", (p: (typeof professionals)[number]) => `${p.yearsExperience} years`],
                ["Overall rating", (p: (typeof professionals)[number]) => {
                  const summary = summarizeReputation(reputationFromStore(store), "practitioner", p.id);
                  return summary.overall === null ? "No published rating yet" : summary.overall.toFixed(1);
                }],
                ["Review count", (p: (typeof professionals)[number]) => String(summarizeReputation(reputationFromStore(store), "practitioner", p.id).reviewCount)],
                ["Punctuality rating", (p: (typeof professionals)[number]) => summarizeReputation(reputationFromStore(store), "practitioner", p.id).categories.find((item) => item.key === "punctuality")?.average?.toFixed(1) || "Not enough data yet"],
                ["Reliability rating", (p: (typeof professionals)[number]) => summarizeReputation(reputationFromStore(store), "practitioner", p.id).categories.find((item) => item.key === "reliability")?.average?.toFixed(1) || "Not enough data yet"],
                ["Repeat clinic rate", (p: (typeof professionals)[number]) => {
                  const rate = summarizeReputation(reputationFromStore(store), "practitioner", p.id).repeatRate;
                  return rate === null ? "Not enough data yet" : `${rate}%`;
                }],
                ["Recommendation", (p: (typeof professionals)[number]) => {
                  const rate = summarizeReputation(reputationFromStore(store), "practitioner", p.id).recommendationPercent;
                  return rate === null ? "Not enough data yet" : `${rate}%`;
                }],
              ].map(([label, render]) => {
                const values = professionals.map((item) => (render as (p: (typeof professionals)[number]) => string)(item));
                const differs = new Set(values).size > 1;
                return (
                <tr key={String(label)} className={differs ? "bg-[#F3F6F5]" : undefined}>
                  <td className="border-b border-[#E5EAE9] p-3 font-medium text-[#102A36]">{label as string}</td>
                  {values.map((value, index) => (
                    <td key={`${label}-${professionals[index].id}`} className="border-b border-[#E5EAE9] p-3 text-[#64748B]">
                      {value}
                    </td>
                  ))}
                </tr>
                );
              })}
            </tbody>
          </table>
          <Link href="/professionals" className="mt-4 inline-block text-sm text-[#087F78]">Clear comparison</Link>
        </div>
      )}
    </div>
  );
}
