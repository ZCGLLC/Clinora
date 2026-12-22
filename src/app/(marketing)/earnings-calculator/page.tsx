import { EarningsCalculator } from "@/components/earnings/earnings-calculator";

export const metadata = { title: "Earnings Calculator" };

export default async function EarningsCalculatorPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; mode?: string }>;
}) {
  const params = await searchParams;
  const role = params.role === "practitioner" ? "practitioner" : "clinic";
  const mode = params.mode === "visiting" || params.mode === "employment" || params.mode === "ownership" ? params.mode : "independent";
  return <EarningsCalculator initialRole={role} initialMode={role === "practitioner" ? mode : "independent"} />;
}
