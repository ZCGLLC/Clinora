import { EarningsCalculator } from "@/components/earnings/earnings-calculator";

export const metadata = { title: "Earnings Calculator" };

export default async function EarningsCalculatorPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const params = await searchParams;
  const role = params.role === "practitioner" ? "practitioner" : "clinic";
  return <EarningsCalculator initialRole={role} />;
}
