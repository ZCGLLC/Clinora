import { safeDivide } from "@/lib/finance/numbers";

export type CompensationModel = "fixed" | "percent" | "hourly";

export type VisitingInput = {
  model: CompensationModel;
  assignmentsPerMonth: number;
  compensationPerAssignment: number;
  procedureRevenue: number;
  revenueSharePercent: number;
  hourlyFee: number;
  hoursPerAssignment: number;
  transportPerAssignment: number;
  materialsPerAssignment: number;
  otherPerAssignment: number;
  platformFeePercent: number;
};

export type VisitingCalculation = {
  grossPerAssignment: number;
  expensesPerAssignment: number;
  netPerAssignment: number;
  monthlyGross: number;
  monthlyExpenses: number;
  monthlyTransport: number;
  monthlyMaterials: number;
  monthlyOther: number;
  monthlyPlatformFee: number;
  monthlyNet: number;
  annualNet: number;
  monthlyHours: number;
  hourlyEarnings: number | null;
};

export function defaultVisitingInput(): VisitingInput {
  return {
    model: "fixed",
    assignmentsPerMonth: 10,
    compensationPerAssignment: 15000,
    procedureRevenue: 40000,
    revenueSharePercent: 40,
    hourlyFee: 5000,
    hoursPerAssignment: 3,
    transportPerAssignment: 1000,
    materialsPerAssignment: 0,
    otherPerAssignment: 500,
    platformFeePercent: 5,
  };
}

export function calculateVisiting(input: VisitingInput): VisitingCalculation | null {
  const values = [
    input.assignmentsPerMonth,
    input.compensationPerAssignment,
    input.procedureRevenue,
    input.revenueSharePercent,
    input.hourlyFee,
    input.hoursPerAssignment,
    input.transportPerAssignment,
    input.materialsPerAssignment,
    input.otherPerAssignment,
    input.platformFeePercent,
  ];
  if (values.some((value) => !Number.isFinite(value) || value < 0)) return null;
  if (input.assignmentsPerMonth > 60 || input.hoursPerAssignment > 24) return null;
  if (input.revenueSharePercent > 100 || input.platformFeePercent > 30) return null;

  let grossPerAssignment = 0;
  if (input.model === "fixed") grossPerAssignment = input.compensationPerAssignment;
  if (input.model === "percent") {
    grossPerAssignment = input.procedureRevenue * (input.revenueSharePercent / 100);
  }
  if (input.model === "hourly") grossPerAssignment = input.hourlyFee * input.hoursPerAssignment;

  const platformFee = grossPerAssignment * (input.platformFeePercent / 100);
  const expensesPerAssignment =
    input.transportPerAssignment +
    input.materialsPerAssignment +
    input.otherPerAssignment +
    platformFee;
  const netPerAssignment = grossPerAssignment - expensesPerAssignment;
  const monthlyHours = input.assignmentsPerMonth * input.hoursPerAssignment;
  const monthlyNet = netPerAssignment * input.assignmentsPerMonth;

  return {
    grossPerAssignment,
    expensesPerAssignment,
    netPerAssignment,
    monthlyGross: grossPerAssignment * input.assignmentsPerMonth,
    monthlyExpenses: expensesPerAssignment * input.assignmentsPerMonth,
    monthlyTransport: input.transportPerAssignment * input.assignmentsPerMonth,
    monthlyMaterials: input.materialsPerAssignment * input.assignmentsPerMonth,
    monthlyOther: input.otherPerAssignment * input.assignmentsPerMonth,
    monthlyPlatformFee: platformFee * input.assignmentsPerMonth,
    monthlyNet,
    annualNet: monthlyNet * 12,
    monthlyHours,
    hourlyEarnings: safeDivide(monthlyNet, monthlyHours),
  };
}

export type IncomeStream = {
  id: "practice" | "visiting" | "employment";
  label: string;
  monthly: number;
  hours: number;
};

export function visitingScenarios(input: VisitingInput) {
  return [
    { id: "fewer", label: "Fewer Assignments", factor: 0.6 },
    { id: "current", label: "Current Assumptions", factor: 1 },
    { id: "more", label: "More Assignments", factor: 1.4 },
  ].map((scenario) => {
    const next = {
      ...input,
      assignmentsPerMonth: Math.min(60, Math.round(input.assignmentsPerMonth * scenario.factor * 10) / 10),
    };
    return { ...scenario, input: next, result: calculateVisiting(next) };
  });
}

export function combineIncome(streams: IncomeStream[]) {
  const monthly = streams.reduce((total, stream) => total + stream.monthly, 0);
  const hours = streams.reduce((total, stream) => total + stream.hours, 0);
  return {
    monthly,
    annual: monthly * 12,
    hours,
    hourly: safeDivide(monthly, hours),
    streams,
  };
}
