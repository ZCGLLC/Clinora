import { roundUp, safeDivide } from "@/lib/finance/numbers";
import type { PractitionerCalculation } from "@/lib/finance/practitioner";

export type EmploymentInput = {
  monthlySalary: number;
  monthlyCommissions: number;
  monthlyBenefits: number;
  monthlyExpenses: number;
  hoursPerWeek: number;
  workingDays: number;
};

export type EmploymentComparison = {
  employmentGross: number;
  employmentExpenses: number;
  employmentMonthlyValue: number;
  employmentAnnualValue: number;
  employmentMonthlyHours: number | null;
  employmentHourly: number | null;
  independentGross: number;
  independentExpenses: number;
  independentMonthly: number;
  independentAnnual: number;
  independentMonthlyHours: number;
  independentHourly: number | null;
  monthlyDifference: number;
  annualDifference: number;
  percentageDifference: number | null;
  requiredMonthlyPatients: number | null;
  requiredDailyPatients: number | null;
  matchNote: string | null;
  favorable: "independent" | "employment" | "equal";
};

export function defaultEmploymentInput(): EmploymentInput {
  return {
    monthlySalary: 150000,
    monthlyCommissions: 0,
    monthlyBenefits: 0,
    monthlyExpenses: 0,
    hoursPerWeek: 40,
    workingDays: 22,
  };
}

export function compareEmployment(
  employment: EmploymentInput,
  practice: PractitionerCalculation,
  practiceWorkingDays: number,
): EmploymentComparison | null {
  const values = [
    employment.monthlySalary,
    employment.monthlyCommissions,
    employment.monthlyBenefits,
    employment.monthlyExpenses,
    employment.hoursPerWeek,
    employment.workingDays,
  ];
  if (values.some((value) => !Number.isFinite(value) || value < 0)) return null;
  if (employment.workingDays < 1 || employment.workingDays > 31) return null;
  if (employment.hoursPerWeek > 100) return null;

  const employmentGross =
    employment.monthlySalary + employment.monthlyCommissions + employment.monthlyBenefits;
  const employmentMonthlyValue = employmentGross - employment.monthlyExpenses;
  const employmentMonthlyHours = (employment.hoursPerWeek * 52) / 12;
  const monthlyDifference = practice.netMonthlyEarnings - employmentMonthlyValue;
  const percentageDifference =
    employmentMonthlyValue > 0 ? (monthlyDifference / employmentMonthlyValue) * 100 : null;

  let requiredMonthlyPatients: number | null = null;
  let matchNote: string | null = null;
  if (practice.contributionPerPatient === null || practice.contributionPerPatient <= 0) {
    matchNote =
      "The entered pricing does not cover the variable cost of treatment, so the patient volume needed to match employment cannot be calculated.";
  } else {
    requiredMonthlyPatients = roundUp(
      (employmentMonthlyValue + practice.rentalExpenses + practice.additionalExpenses) /
        practice.contributionPerPatient,
    );
  }

  const favorable =
    monthlyDifference > 0 ? "independent" : monthlyDifference < 0 ? "employment" : "equal";

  return {
    employmentGross,
    employmentExpenses: employment.monthlyExpenses,
    employmentMonthlyValue,
    employmentAnnualValue: employmentMonthlyValue * 12,
    employmentMonthlyHours,
    employmentHourly: safeDivide(employmentMonthlyValue, employmentMonthlyHours),
    independentGross: practice.grossMonthlyRevenue,
    independentExpenses: practice.totalExpenses,
    independentMonthly: practice.netMonthlyEarnings,
    independentAnnual: practice.annualEarnings,
    independentMonthlyHours: practice.scheduledHours,
    independentHourly: practice.hourlyEarnings,
    monthlyDifference,
    annualDifference: monthlyDifference * 12,
    percentageDifference,
    requiredMonthlyPatients,
    requiredDailyPatients:
      requiredMonthlyPatients === null
        ? null
        : safeDivide(requiredMonthlyPatients, practiceWorkingDays),
    matchNote,
    favorable,
  };
}
