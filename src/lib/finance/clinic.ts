import { roundUp, safeDivide, sum } from "@/lib/finance/numbers";

export const CLINIC_SPECIALTIES = [
  "Dentistry",
  "Dermatology",
  "Aesthetic Medicine",
  "Multispecialty Clinic",
] as const;

export const RENTAL_SPACE_TYPES = [
  "Dental Chair",
  "Treatment Room",
  "Consultation Room",
  "Procedure Room",
  "Dermatology Room",
  "Aesthetic Treatment Room",
] as const;

export const CLINIC_EXPENSE_FIELDS = [
  { key: "staff", label: "Additional staff salaries" },
  { key: "utilities", label: "Electricity and utilities" },
  { key: "maintenance", label: "Equipment maintenance" },
  { key: "cleaning", label: "Cleaning and sterilization" },
  { key: "consumables", label: "Additional consumables" },
  { key: "admin", label: "Administrative expenses" },
  { key: "other", label: "Other operating expenses" },
] as const;

export type ClinicExpenseKey = (typeof CLINIC_EXPENSE_FIELDS)[number]["key"];

export type ClinicExpenses = Record<ClinicExpenseKey, number>;

export type RentalSpaceInput = {
  id: string;
  name: string;
  type: string;
  hourlyRate: number;
  hoursPerDay: number;
  daysPerMonth: number;
  occupancyPercent: number;
};

export type ClinicCalculatorInput = {
  specialty: string;
  spaceType: string;
  spaceCount: number;
  hoursPerDay: number;
  daysPerMonth: number;
  hourlyRate: number;
  occupancyPercent: number;
  expenses: ClinicExpenses;
  commissionPercent: number;
  multiSpace: boolean;
  rentalSpaces: RentalSpaceInput[];
};

export type SpaceResult = {
  id: string;
  name: string;
  type: string;
  availableHours: number;
  bookedHours: number;
  unbookedHours: number;
  grossMonthlyRevenue: number;
  maximumMonthlyRevenue: number;
  occupancyPercent: number;
};

export type ClinicCalculation = {
  spaces: SpaceResult[];
  availableHours: number;
  bookedHours: number;
  unbookedHours: number;
  occupancyPercent: number;
  maximumMonthlyRevenue: number;
  grossMonthlyRevenue: number;
  commission: number;
  additionalExpenses: number;
  netMonthlyContribution: number;
  annualGrossRevenue: number;
  annualNetContribution: number;
  weeklyGrossRevenue: number;
  dailyGrossRevenue: number | null;
  breakEvenBookedHours: number | null;
  breakEvenOccupancy: number | null;
  breakEvenNote: string | null;
  unusedRevenuePotential: number;
  commissionPercent: number;
};

export const emptyClinicExpenses = (): ClinicExpenses => ({
  staff: 0,
  utilities: 0,
  maintenance: 0,
  cleaning: 0,
  consumables: 0,
  admin: 0,
  other: 0,
});

export function defaultClinicInput(): ClinicCalculatorInput {
  return {
    specialty: "Dentistry",
    spaceType: "Dental Chair",
    spaceCount: 2,
    hoursPerDay: 4,
    daysPerMonth: 25,
    hourlyRate: 3000,
    occupancyPercent: 50,
    expenses: emptyClinicExpenses(),
    commissionPercent: 0,
    multiSpace: false,
    rentalSpaces: [
      {
        id: "space-a",
        name: "Dental Chair A",
        type: "Dental Chair",
        hourlyRate: 3500,
        hoursPerDay: 4,
        daysPerMonth: 25,
        occupancyPercent: 60,
      },
      {
        id: "space-b",
        name: "Dental Chair B",
        type: "Dental Chair",
        hourlyRate: 3000,
        hoursPerDay: 6,
        daysPerMonth: 25,
        occupancyPercent: 50,
      },
    ],
  };
}

function validSpace(space: {
  spaceCount: number;
  hoursPerDay: number;
  daysPerMonth: number;
  hourlyRate: number;
  occupancyPercent: number;
}): boolean {
  return (
    Number.isFinite(space.spaceCount) &&
    space.spaceCount >= 1 &&
    space.spaceCount <= 50 &&
    Number.isFinite(space.hoursPerDay) &&
    space.hoursPerDay >= 1 &&
    space.hoursPerDay <= 24 &&
    Number.isFinite(space.daysPerMonth) &&
    space.daysPerMonth >= 1 &&
    space.daysPerMonth <= 31 &&
    Number.isFinite(space.hourlyRate) &&
    space.hourlyRate >= 100 &&
    space.hourlyRate <= 100000 &&
    Number.isFinite(space.occupancyPercent) &&
    space.occupancyPercent >= 0 &&
    space.occupancyPercent <= 100
  );
}

function spaceResult(
  id: string,
  name: string,
  type: string,
  spaceCount: number,
  hoursPerDay: number,
  daysPerMonth: number,
  hourlyRate: number,
  occupancyPercent: number,
): SpaceResult {
  const availableHours = spaceCount * hoursPerDay * daysPerMonth;
  const bookedHours = availableHours * (occupancyPercent / 100);
  return {
    id,
    name,
    type,
    availableHours,
    bookedHours,
    unbookedHours: availableHours - bookedHours,
    grossMonthlyRevenue: bookedHours * hourlyRate,
    maximumMonthlyRevenue: availableHours * hourlyRate,
    occupancyPercent,
  };
}

export function calculateClinic(input: ClinicCalculatorInput): ClinicCalculation | null {
  const commissionPercent = input.commissionPercent;
  if (!Number.isFinite(commissionPercent) || commissionPercent < 0 || commissionPercent > 30) {
    return null;
  }
  const expenseValues = Object.values(input.expenses);
  if (expenseValues.some((value) => !Number.isFinite(value) || value < 0)) return null;

  let spaces: SpaceResult[] = [];
  if (input.multiSpace) {
    if (input.rentalSpaces.length === 0) return null;
    for (const space of input.rentalSpaces) {
      if (
        !validSpace({
          spaceCount: 1,
          hoursPerDay: space.hoursPerDay,
          daysPerMonth: space.daysPerMonth,
          hourlyRate: space.hourlyRate,
          occupancyPercent: space.occupancyPercent,
        })
      ) {
        return null;
      }
      spaces.push(
        spaceResult(
          space.id,
          space.name.trim() || "Rental space",
          space.type,
          1,
          space.hoursPerDay,
          space.daysPerMonth,
          space.hourlyRate,
          space.occupancyPercent,
        ),
      );
    }
  } else {
    if (
      !validSpace({
        spaceCount: input.spaceCount,
        hoursPerDay: input.hoursPerDay,
        daysPerMonth: input.daysPerMonth,
        hourlyRate: input.hourlyRate,
        occupancyPercent: input.occupancyPercent,
      })
    ) {
      return null;
    }
    spaces = [
      spaceResult(
        "simple",
        input.spaceType,
        input.spaceType,
        input.spaceCount,
        input.hoursPerDay,
        input.daysPerMonth,
        input.hourlyRate,
        input.occupancyPercent,
      ),
    ];
  }

  const availableHours = sum(spaces.map((space) => space.availableHours));
  const bookedHours = sum(spaces.map((space) => space.bookedHours));
  const grossMonthlyRevenue = sum(spaces.map((space) => space.grossMonthlyRevenue));
  const maximumMonthlyRevenue = sum(spaces.map((space) => space.maximumMonthlyRevenue));
  const additionalExpenses = sum(expenseValues);
  const commission = grossMonthlyRevenue * (commissionPercent / 100);
  const netMonthlyContribution = grossMonthlyRevenue - commission - additionalExpenses;
  const occupancyPercent = safeDivide(bookedHours, availableHours);
  const weightedRate = safeDivide(maximumMonthlyRevenue, availableHours);
  const netRate =
    weightedRate === null ? null : weightedRate * (1 - commissionPercent / 100);
  const breakEvenBookedHours =
    netRate === null || netRate <= 0 ? null : additionalExpenses / netRate;
  const breakEvenOccupancy =
    breakEvenBookedHours === null ? null : safeDivide(breakEvenBookedHours, availableHours);
  const breakEvenOccupancyPercent =
    breakEvenOccupancy === null ? null : breakEvenOccupancy * 100;

  let breakEvenNote: string | null = null;
  if (additionalExpenses === 0) {
    breakEvenNote = "No additional operating expenses are entered, so rental income covers costs from the first booked hour after any commission.";
  } else if (netRate === null || netRate <= 0) {
    breakEvenNote = "The entered commission leaves no rental income to cover operating expenses.";
  } else if (breakEvenOccupancyPercent !== null && breakEvenOccupancyPercent > 100) {
    breakEvenNote =
      "The entered expenses exceed the earning potential of the available rental capacity.";
  }

  const daysForDaily = input.multiSpace
    ? Math.max(...input.rentalSpaces.map((space) => space.daysPerMonth))
    : input.daysPerMonth;

  return {
    spaces,
    availableHours,
    bookedHours,
    unbookedHours: availableHours - bookedHours,
    occupancyPercent: occupancyPercent === null ? 0 : occupancyPercent * 100,
    maximumMonthlyRevenue,
    grossMonthlyRevenue,
    commission,
    additionalExpenses,
    netMonthlyContribution,
    annualGrossRevenue: grossMonthlyRevenue * 12,
    annualNetContribution: netMonthlyContribution * 12,
    weeklyGrossRevenue: (grossMonthlyRevenue * 12) / 52,
    dailyGrossRevenue: safeDivide(grossMonthlyRevenue, daysForDaily),
    breakEvenBookedHours,
    breakEvenOccupancy: breakEvenOccupancyPercent,
    breakEvenNote,
    unusedRevenuePotential: maximumMonthlyRevenue - grossMonthlyRevenue,
    commissionPercent,
  };
}

export function clinicAtOccupancy(
  input: ClinicCalculatorInput,
  occupancyPercent: number,
): ClinicCalculation | null {
  if (input.multiSpace) {
    return calculateClinic({
      ...input,
      rentalSpaces: input.rentalSpaces.map((space) => ({ ...space, occupancyPercent })),
    });
  }
  return calculateClinic({ ...input, occupancyPercent });
}

export function clinicScenarios(input: ClinicCalculatorInput) {
  return [
    { id: "conservative", label: "Conservative", occupancyPercent: 25 },
    { id: "moderate", label: "Moderate", occupancyPercent: 50 },
    { id: "high", label: "High utilization", occupancyPercent: 85 },
  ].map((scenario) => ({
    ...scenario,
    result: clinicAtOccupancy(input, scenario.occupancyPercent),
  }));
}

export function requiredOccupancyMessage(result: ClinicCalculation): string | null {
  if (result.breakEvenOccupancy === null) return result.breakEvenNote;
  if (result.breakEvenOccupancy > 100) return result.breakEvenNote;
  return null;
}

export { roundUp };
