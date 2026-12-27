import { formatMoney, formatQuantity } from "@/lib/finance/numbers";
import { calculateClinic, type ClinicCalculation, type ClinicCalculatorInput } from "@/lib/finance/clinic";
import type { EmploymentComparison } from "@/lib/finance/employment";
import type { OwnershipComparison } from "@/lib/finance/ownership";
import {
  calculatePractitioner,
  type PractitionerCalculation,
  type PractitionerCalculatorInput,
} from "@/lib/finance/practitioner";
import type { VisitingCalculation, VisitingInput } from "@/lib/finance/visiting";

export type FinancialInsight = {
  id: string;
  text: string;
  tone: "neutral" | "positive" | "caution";
};

export function clinicInsights(
  input: ClinicCalculatorInput,
  result: ClinicCalculation,
): FinancialInsight[] {
  const insights: FinancialInsight[] = [
    {
      id: "clinic-gross",
      tone: result.grossMonthlyRevenue > 0 ? "positive" : "neutral",
      text: `At ${formatQuantity(result.occupancyPercent, 0)}% occupancy, your clinic could generate ${formatMoney(result.grossMonthlyRevenue)} in additional monthly rental revenue.`,
    },
    {
      id: "clinic-capacity",
      tone: "neutral",
      text: `Your existing rental capacity has a maximum monthly revenue potential of ${formatMoney(result.maximumMonthlyRevenue)}.`,
    },
    {
      id: "clinic-unbooked",
      tone: "neutral",
      text: `Your clinic has an estimated ${formatQuantity(result.unbookedHours, 0)} unbooked rental hours remaining each month.`,
    },
  ];

  const higher = calculateClinic(
    input.multiSpace
      ? {
          ...input,
          rentalSpaces: input.rentalSpaces.map((space) => ({
            ...space,
            occupancyPercent: Math.min(100, space.occupancyPercent + 10),
          })),
        }
      : { ...input, occupancyPercent: Math.min(100, input.occupancyPercent + 10) },
  );
  if (higher && higher.grossMonthlyRevenue > result.grossMonthlyRevenue) {
    insights.push({
      id: "clinic-lift",
      tone: "positive",
      text: `Increasing occupancy by 10 percentage points could generate an additional ${formatMoney(higher.grossMonthlyRevenue - result.grossMonthlyRevenue)} in monthly gross revenue.`,
    });
  }

  if (result.netMonthlyContribution < 0) {
    insights.push({
      id: "clinic-negative",
      tone: "caution",
      text: `After the expenses and optional commission entered, the estimated monthly contribution is ${formatMoney(result.netMonthlyContribution)}.`,
    });
  }
  if (result.breakEvenNote) {
    insights.push({ id: "clinic-breakeven", tone: "caution", text: result.breakEvenNote });
  }
  return insights;
}

export function practitionerInsights(
  input: PractitionerCalculatorInput,
  result: PractitionerCalculation,
  comparison?: EmploymentComparison | null,
  ownership?: OwnershipComparison | null,
): FinancialInsight[] {
  const insights: FinancialInsight[] = [
    {
      id: "practice-earnings",
      tone: result.netMonthlyEarnings >= 0 ? "positive" : "caution",
      text: `Based on your assumptions, your estimated independent monthly earnings are ${formatMoney(result.netMonthlyEarnings)}.`,
    },
  ];

  if (result.grossMonthlyRevenue > 0) {
    const rentShare = (result.rentalExpenses / result.grossMonthlyRevenue) * 100;
    insights.push({
      id: "practice-rent-share",
      tone: "neutral",
      text: `Your estimated clinic rental expenses represent ${formatQuantity(rentShare, 0)}% of your gross patient revenue.`,
    });
  }

  if (result.serviceFee > 0) {
    insights.push({
      id: "practice-rental-fee",
      tone: "neutral",
      text: `The Clinova practitioner fee in this projection is ${formatMoney(result.serviceFee)}, charged on clinic rental expenses only.`,
    });
  }

  if (input.calculationMode === "average" && result.contributionPerPatient && result.contributionPerPatient > 0) {
    const extra = calculatePractitioner({
      ...input,
      patientsPerDay: input.patientsPerDay + 1,
    });
    if (extra) {
      const delta = extra.netMonthlyEarnings - result.netMonthlyEarnings;
      insights.push({
        id: "practice-one-more",
        tone: delta >= 0 ? "positive" : "caution",
        text: `Adding one additional patient per working day could change estimated monthly earnings by ${formatMoney(delta)}, assuming sufficient appointment capacity. Rental hours stay the same.`,
      });
    }
  }

  const matchTarget = comparison?.finalRequiredMonthlyPatients ?? comparison?.requiredMonthlyPatients;
  if (matchTarget) {
    insights.push({
      id: "practice-match",
      tone: "neutral",
      text: `You would need approximately ${formatQuantity(matchTarget, 0)} patients per month to match your current employment income.`,
    });
  } else if (comparison?.targetImpossibleReason) {
    insights.push({
      id: "practice-match-impossible",
      tone: "caution",
      text: comparison.targetImpossibleReason,
    });
  }
  if (comparison && comparison.favorable === "employment") {
    insights.push({
      id: "practice-employment-higher",
      tone: "caution",
      text: `On these assumptions, current employment produces a higher monthly financial value by ${formatMoney(Math.abs(comparison.monthlyDifference))}.`,
    });
  }
  if (ownership && ownership.initialCapitalDifference > 0) {
    insights.push({
      id: "practice-capital",
      tone: "positive",
      text: `Renting clinical space could reduce the initial capital requirement by ${formatMoney(ownership.initialCapitalDifference)}.`,
    });
  }
  if (result.capacityWarning) {
    insights.push({ id: "practice-capacity", tone: "caution", text: result.capacityWarning });
  }
  if (result.breakEvenNote) {
    insights.push({ id: "practice-breakeven", tone: "caution", text: result.breakEvenNote });
  }
  return insights;
}

export function visitingInsights(input: VisitingInput, result: VisitingCalculation): FinancialInsight[] {
  return [
    {
      id: "visiting-net",
      tone: result.monthlyNet >= 0 ? "positive" : "caution",
      text: `Based on ${formatQuantity(input.assignmentsPerMonth, 0)} assignments, estimated visiting earnings are ${formatMoney(result.monthlyNet)} a month after transport, professional expenses and any hypothetical fee.`,
    },
    {
      id: "visiting-assignment",
      tone: "neutral",
      text: `Each assignment contributes ${formatMoney(result.netPerAssignment)} after ${formatMoney(result.expensesPerAssignment)} of assignment expenses.`,
    },
    {
      id: "visiting-annual",
      tone: "neutral",
      text: `The same monthly assumptions project ${formatMoney(result.annualNet)} across a year. This is a projection, not recorded income.`,
    },
  ];
}
