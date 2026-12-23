import { roundUp, safeDivide, sum } from "@/lib/finance/numbers";

export const PRACTITIONER_SPECIALTIES = [
  "General Dentist",
  "Endodontist",
  "Orthodontist",
  "Prosthodontist",
  "Oral Surgeon",
  "Periodontist",
  "Pediatric Dentist",
  "Dermatologist",
  "Aesthetic Physician",
  "Other Healthcare Professional",
] as const;

export const PRACTITIONER_EXPENSE_FIELDS = [
  { key: "assistant", label: "Assistant expenses" },
  { key: "equipment", label: "Additional equipment charges" },
  { key: "laboratory", label: "Laboratory expenses" },
  { key: "marketing", label: "Marketing expenses" },
  { key: "transport", label: "Transportation expenses" },
  { key: "admin", label: "Administrative expenses" },
  { key: "other", label: "Other professional expenses" },
] as const;

export type PractitionerExpenseKey = (typeof PRACTITIONER_EXPENSE_FIELDS)[number]["key"];
export type PractitionerExpenses = Record<PractitionerExpenseKey, number>;

export type ProcedureInput = {
  id: string;
  name: string;
  count: number;
  revenue: number;
  materialCost: number;
  laboratoryCost: number;
  minutes: number;
};

export type PractitionerCalculatorInput = {
  specialty: string;
  patientsPerDay: number;
  revenuePerPatient: number;
  workingDays: number;
  rentalHoursPerDay: number;
  hourlyRate: number;
  materialCostPerPatient: number;
  expenses: PractitionerExpenses;
  serviceFeePercent: number;
  appointmentMinutes: number;
  calculationMode: "average" | "procedure";
  procedures: ProcedureInput[];
};

export type PractitionerCalculation = {
  mode: "average" | "procedure";
  monthlyPatients: number;
  grossMonthlyRevenue: number;
  rentalExpenses: number;
  materialExpenses: number;
  laboratoryExpenses: number;
  serviceFee: number;
  additionalExpenses: number;
  totalExpenses: number;
  netMonthlyEarnings: number;
  annualEarnings: number;
  dailyEarnings: number | null;
  hourlyEarnings: number | null;
  earningsMargin: number | null;
  contributionPerPatient: number | null;
  breakEvenMonthlyPatients: number | null;
  breakEvenPatientsPerDay: number | null;
  breakEvenNote: string | null;
  scheduledHours: number;
  requiredHours: number | null;
  capacityWarning: string | null;
  procedureBreakdown: { name: string; revenue: number; costs: number }[];
};

export const emptyPractitionerExpenses = (): PractitionerExpenses => ({
  assistant: 0,
  equipment: 0,
  laboratory: 0,
  marketing: 0,
  transport: 0,
  admin: 0,
  other: 0,
});

export const DENTAL_PROCEDURE_SAMPLES: Omit<ProcedureInput, "id">[] = [
  { name: "Consultation", count: 20, revenue: 3000, materialCost: 200, laboratoryCost: 0, minutes: 20 },
  { name: "Scaling and polishing", count: 12, revenue: 8000, materialCost: 800, laboratoryCost: 0, minutes: 40 },
  { name: "Dental fillings", count: 10, revenue: 12000, materialCost: 1500, laboratoryCost: 0, minutes: 45 },
  { name: "Root canal treatment", count: 4, revenue: 35000, materialCost: 4000, laboratoryCost: 2000, minutes: 90 },
];

export const DERMA_PROCEDURE_SAMPLES: Omit<ProcedureInput, "id">[] = [
  { name: "Consultation", count: 24, revenue: 4000, materialCost: 200, laboratoryCost: 0, minutes: 20 },
  { name: "Chemical peel", count: 8, revenue: 15000, materialCost: 2500, laboratoryCost: 0, minutes: 40 },
  { name: "Microneedling", count: 6, revenue: 22000, materialCost: 3500, laboratoryCost: 0, minutes: 50 },
  { name: "Acne treatment", count: 10, revenue: 9000, materialCost: 1200, laboratoryCost: 0, minutes: 30 },
];

export function defaultPractitionerInput(): PractitionerCalculatorInput {
  return {
    specialty: "General Dentist",
    patientsPerDay: 5,
    revenuePerPatient: 8000,
    workingDays: 20,
    rentalHoursPerDay: 4,
    hourlyRate: 3000,
    materialCostPerPatient: 600,
    expenses: emptyPractitionerExpenses(),
    serviceFeePercent: 0,
    appointmentMinutes: 40,
    calculationMode: "average",
    procedures: DENTAL_PROCEDURE_SAMPLES.map((sample, index) => ({
      ...sample,
      id: `procedure-${index + 1}`,
    })),
  };
}

function expensesValid(expenses: PractitionerExpenses): boolean {
  return Object.values(expenses).every((value) => Number.isFinite(value) && value >= 0);
}

export function calculatePractitioner(
  input: PractitionerCalculatorInput,
): PractitionerCalculation | null {
  if (
    !Number.isFinite(input.workingDays) ||
    input.workingDays < 1 ||
    input.workingDays > 31 ||
    !Number.isFinite(input.rentalHoursPerDay) ||
    input.rentalHoursPerDay < 1 ||
    input.rentalHoursPerDay > 24 ||
    !Number.isFinite(input.hourlyRate) ||
    input.hourlyRate < 100 ||
    input.hourlyRate > 100000 ||
    !Number.isFinite(input.serviceFeePercent) ||
    input.serviceFeePercent < 0 ||
    input.serviceFeePercent > 30 ||
    !expensesValid(input.expenses)
  ) {
    return null;
  }

  const laboratoryFromExpenses = input.calculationMode === "average" ? input.expenses.laboratory : 0;
  const additionalExpenses = sum(Object.values(input.expenses)) - laboratoryFromExpenses;
  const scheduledHours = input.rentalHoursPerDay * input.workingDays;
  const rentalExpenses = scheduledHours * input.hourlyRate;

  if (input.calculationMode === "procedure") {
    if (input.procedures.length === 0) return null;
    for (const procedure of input.procedures) {
      if (
        !Number.isFinite(procedure.count) ||
        procedure.count < 0 ||
        !Number.isFinite(procedure.revenue) ||
        procedure.revenue < 0 ||
        !Number.isFinite(procedure.materialCost) ||
        procedure.materialCost < 0 ||
        !Number.isFinite(procedure.laboratoryCost) ||
        procedure.laboratoryCost < 0 ||
        !Number.isFinite(procedure.minutes) ||
        procedure.minutes <= 0
      ) {
        return null;
      }
    }
    const monthlyPatients = sum(input.procedures.map((procedure) => procedure.count));
    const grossMonthlyRevenue = sum(
      input.procedures.map((procedure) => procedure.count * procedure.revenue),
    );
    const materialExpenses = sum(
      input.procedures.map((procedure) => procedure.count * procedure.materialCost),
    );
    const laboratoryExpenses = sum(
      input.procedures.map((procedure) => procedure.count * procedure.laboratoryCost),
    );
    const serviceFee = grossMonthlyRevenue * (input.serviceFeePercent / 100);
    const totalExpenses =
      rentalExpenses + materialExpenses + laboratoryExpenses + serviceFee + additionalExpenses;
    const netMonthlyEarnings = grossMonthlyRevenue - totalExpenses;
    const requiredHours =
      sum(input.procedures.map((procedure) => procedure.count * procedure.minutes)) / 60;
    const contributionPool = grossMonthlyRevenue - materialExpenses - laboratoryExpenses - serviceFee;
    const contributionPerPatient = safeDivide(contributionPool, monthlyPatients);
    return finishPractitioner({
      mode: "procedure",
      monthlyPatients,
      grossMonthlyRevenue,
      rentalExpenses,
      materialExpenses,
      laboratoryExpenses,
      serviceFee,
      additionalExpenses,
      totalExpenses,
      netMonthlyEarnings,
      workingDays: input.workingDays,
      scheduledHours,
      requiredHours,
      contributionPerPatient,
      appointmentMinutes: input.appointmentMinutes,
      procedureBreakdown: input.procedures.map((procedure) => ({
        name: procedure.name.trim() || "Procedure",
        revenue: procedure.count * procedure.revenue,
        costs: procedure.count * (procedure.materialCost + procedure.laboratoryCost),
      })),
    });
  }

  if (
    !Number.isFinite(input.patientsPerDay) ||
    input.patientsPerDay < 0 ||
    input.patientsPerDay > 50 ||
    !Number.isFinite(input.revenuePerPatient) ||
    input.revenuePerPatient < 0 ||
    input.revenuePerPatient > 1000000 ||
    !Number.isFinite(input.materialCostPerPatient) ||
    input.materialCostPerPatient < 0
  ) {
    return null;
  }

  const monthlyPatients = input.patientsPerDay * input.workingDays;
  const grossMonthlyRevenue = monthlyPatients * input.revenuePerPatient;
  const materialExpenses = monthlyPatients * input.materialCostPerPatient;
  const laboratoryExpenses = input.expenses.laboratory;
  const serviceFee = grossMonthlyRevenue * (input.serviceFeePercent / 100);
  const totalExpenses = rentalExpenses + materialExpenses + laboratoryExpenses + serviceFee + additionalExpenses;
  const netMonthlyEarnings = grossMonthlyRevenue - totalExpenses;
  const contributionPerPatient =
    input.revenuePerPatient * (1 - input.serviceFeePercent / 100) - input.materialCostPerPatient;
  const requiredHours =
    Number.isFinite(input.appointmentMinutes) && input.appointmentMinutes > 0
      ? (monthlyPatients * input.appointmentMinutes) / 60
      : null;

  return finishPractitioner({
    mode: "average",
    monthlyPatients,
    grossMonthlyRevenue,
    rentalExpenses,
    materialExpenses,
    laboratoryExpenses,
    serviceFee,
    additionalExpenses,
    totalExpenses,
    netMonthlyEarnings,
    workingDays: input.workingDays,
    scheduledHours,
    requiredHours,
    contributionPerPatient,
    appointmentMinutes: input.appointmentMinutes,
    procedureBreakdown: [],
  });
}

function finishPractitioner(input: {
  mode: "average" | "procedure";
  monthlyPatients: number;
  grossMonthlyRevenue: number;
  rentalExpenses: number;
  materialExpenses: number;
  laboratoryExpenses: number;
  serviceFee: number;
  additionalExpenses: number;
  totalExpenses: number;
  netMonthlyEarnings: number;
  workingDays: number;
  scheduledHours: number;
  requiredHours: number | null;
  contributionPerPatient: number | null;
  appointmentMinutes: number;
  procedureBreakdown: { name: string; revenue: number; costs: number }[];
}): PractitionerCalculation {
  const earningsMargin =
    input.grossMonthlyRevenue === 0
      ? null
      : safeDivide(input.netMonthlyEarnings, input.grossMonthlyRevenue);

  let breakEvenMonthlyPatients: number | null = null;
  let breakEvenNote: string | null = null;
  if (input.contributionPerPatient === null || input.contributionPerPatient <= 0) {
    breakEvenNote =
      "The entered pricing does not cover the variable cost of treatment, so a patient break-even cannot be calculated.";
  } else {
    breakEvenMonthlyPatients = roundUp(
      (input.rentalExpenses + input.additionalExpenses) / input.contributionPerPatient,
    );
  }

  let capacityWarning: string | null = null;
  if (input.requiredHours !== null && input.requiredHours > input.scheduledHours + 1e-9) {
    capacityWarning = `Estimated treatment time is ${input.requiredHours.toFixed(1)} hours, which is more than the ${input.scheduledHours.toFixed(1)} rented hours entered. This is a scheduling check only, not a clinical recommendation.`;
  }

  return {
    mode: input.mode,
    monthlyPatients: input.monthlyPatients,
    grossMonthlyRevenue: input.grossMonthlyRevenue,
    rentalExpenses: input.rentalExpenses,
    materialExpenses: input.materialExpenses,
    laboratoryExpenses: input.laboratoryExpenses,
    serviceFee: input.serviceFee,
    additionalExpenses: input.additionalExpenses,
    totalExpenses: input.totalExpenses,
    netMonthlyEarnings: input.netMonthlyEarnings,
    annualEarnings: input.netMonthlyEarnings * 12,
    dailyEarnings: safeDivide(input.netMonthlyEarnings, input.workingDays),
    hourlyEarnings: safeDivide(input.netMonthlyEarnings, input.scheduledHours),
    earningsMargin: earningsMargin === null ? null : earningsMargin * 100,
    contributionPerPatient: input.contributionPerPatient,
    breakEvenMonthlyPatients,
    breakEvenPatientsPerDay:
      breakEvenMonthlyPatients === null
        ? null
        : safeDivide(breakEvenMonthlyPatients, input.workingDays),
    breakEvenNote,
    scheduledHours: input.scheduledHours,
    requiredHours: input.requiredHours,
    capacityWarning,
    procedureBreakdown: input.procedureBreakdown,
  };
}

export function practitionerAtVolume(
  input: PractitionerCalculatorInput,
  factor: number,
): PractitionerCalculation | null {
  if (input.calculationMode === "procedure") {
    return calculatePractitioner({
      ...input,
      procedures: input.procedures.map((procedure) => ({
        ...procedure,
        count: procedure.count * factor,
      })),
    });
  }
  return calculatePractitioner({
    ...input,
    patientsPerDay: Math.min(50, input.patientsPerDay * factor),
  });
}

export function practitionerScenarios(input: PractitionerCalculatorInput) {
  return [
    { id: "conservative", label: "Conservative", factor: 0.6 },
    { id: "current", label: "Current Assumptions", factor: 1 },
    { id: "high", label: "High Demand", factor: 1.4 },
  ].map((scenario) => ({
    ...scenario,
    result: practitionerAtVolume(input, scenario.factor),
  }));
}
