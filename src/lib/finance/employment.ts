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
  maxMonthlyAppointments: number | null;
  capacityWarning: string | null;
  additionalRentalHours: number | null;
  additionalRentalCost: number | null;
  adjustedRequiredMonthlyPatients: number | null;
  finalRequiredMonthlyPatients: number | null;
  finalRentalHours: number | null;
  finalRentalCost: number | null;
  targetImpossibleReason: string | null;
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

export type CapacitySchedule = {
  rentalHoursPerDay: number;
  workingDays: number;
  appointmentMinutes: number;
  hourlyRate: number;
  payerFeePercent?: number;
};

export function monthlyAppointmentCapacity(schedule: CapacitySchedule): number | null {
  if (
    !Number.isFinite(schedule.rentalHoursPerDay) ||
    !Number.isFinite(schedule.workingDays) ||
    !Number.isFinite(schedule.appointmentMinutes) ||
    schedule.rentalHoursPerDay <= 0 ||
    schedule.workingDays <= 0 ||
    schedule.appointmentMinutes <= 0
  ) {
    return null;
  }
  const minutes = schedule.rentalHoursPerDay * schedule.workingDays * 60;
  return Math.floor(minutes / schedule.appointmentMinutes);
}

export function compareEmployment(
  employment: EmploymentInput,
  practice: PractitionerCalculation,
  practiceWorkingDays: number,
  schedule?: CapacitySchedule,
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
      (employmentMonthlyValue + practice.rentalExpenses + practice.serviceFee + practice.additionalExpenses) /
        practice.contributionPerPatient,
    );
  }

  const favorable =
    monthlyDifference > 0 ? "independent" : monthlyDifference < 0 ? "employment" : "equal";

  const maxMonthlyAppointments = schedule ? monthlyAppointmentCapacity(schedule) : null;
  let capacityWarning: string | null = null;
  let additionalRentalHours: number | null = null;
  let additionalRentalCost: number | null = null;
  let adjustedRequiredMonthlyPatients = requiredMonthlyPatients;
  let finalRequiredMonthlyPatients = requiredMonthlyPatients;
  let finalRentalHours: number | null = schedule
    ? schedule.rentalHoursPerDay * schedule.workingDays
    : null;
  const feeFactor = 1 + Math.max(0, schedule?.payerFeePercent || 0) / 100;
  let finalRentalCost: number | null = schedule ? practice.rentalExpenses * feeFactor : null;
  let targetImpossibleReason: string | null = matchNote;

  if (practice.contributionPerPatient !== null && practice.contributionPerPatient <= 0) {
    targetImpossibleReason = matchNote;
    finalRequiredMonthlyPatients = null;
  } else if (schedule && practice.contributionPerPatient && practice.contributionPerPatient > 0) {
    const solved = smallestMatchingAppointments({
      employmentMonthlyValue,
      contributionPerPatient: practice.contributionPerPatient,
      additionalExpenses: practice.additionalExpenses,
      scheduledRentalCost: practice.rentalExpenses,
      schedule,
    });
    if (solved === null) {
      targetImpossibleReason =
        "No whole number of appointments can match the employment income under the entered contribution and rental assumptions.";
      finalRequiredMonthlyPatients = null;
      matchNote = targetImpossibleReason;
    } else {
      finalRequiredMonthlyPatients = solved.appointments;
      finalRentalHours = solved.rentalHours;
      finalRentalCost = solved.rentalCost;
      adjustedRequiredMonthlyPatients = solved.appointments;
      if (maxMonthlyAppointments !== null && solved.appointments > maxMonthlyAppointments) {
        const scheduledHours = schedule.rentalHoursPerDay * schedule.workingDays;
        additionalRentalHours = Math.round((solved.rentalHours - scheduledHours) * 100) / 100;
        additionalRentalCost = Math.max(0, solved.rentalCost - practice.rentalExpenses * feeFactor);
        capacityWarning = `Your current rental schedule accommodates approximately ${maxMonthlyAppointments} appointments per month.`;
        matchNote = `${capacityWarning} The smallest whole number of appointments that matches employment income, after the extra rental time those appointments require, is ${solved.appointments}. That target needs ${formatHoursAndMinutes(additionalRentalHours)} extra and ${Math.round(additionalRentalCost).toLocaleString("en-PK")} extra rent, for ${formatHoursAndMinutes(solved.rentalHours)} and ${Math.round(solved.rentalCost).toLocaleString("en-PK")} in rental expense. This schedule check is not a clinical recommendation.`;
        targetImpossibleReason = null;
      } else {
        targetImpossibleReason = null;
      }
    }
  }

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
    maxMonthlyAppointments,
    capacityWarning,
    additionalRentalHours,
    additionalRentalCost,
    adjustedRequiredMonthlyPatients,
    finalRequiredMonthlyPatients,
    finalRentalHours,
    finalRentalCost,
    targetImpossibleReason,
  };
}

export function formatRentalDuration(hours: number): string {
  return formatHoursAndMinutes(hours);
}

function formatHoursAndMinutes(hours: number): string {
  const totalMinutes = Math.round(hours * 60);
  const wholeHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (minutes === 0) return wholeHours === 1 ? "1 hour" : `${wholeHours} hours`;
  return `${wholeHours} hours and ${minutes} minutes`;
}

function smallestMatchingAppointments(input: {
  employmentMonthlyValue: number;
  contributionPerPatient: number;
  additionalExpenses: number;
  scheduledRentalCost: number;
  schedule: CapacitySchedule;
}): { appointments: number; rentalHours: number; rentalCost: number } | null {
  const scheduledHours = input.schedule.rentalHoursPerDay * input.schedule.workingDays;
  for (let appointments = 1; appointments <= 5000; appointments += 1) {
    const rentalHours = (appointments * input.schedule.appointmentMinutes) / 60;
    const feeFactor = 1 + Math.max(0, input.schedule.payerFeePercent || 0) / 100;
    const rentalBase =
      rentalHours > scheduledHours ? rentalHours * input.schedule.hourlyRate : input.scheduledRentalCost;
    const rentalCost = rentalBase * feeFactor;
    const net = appointments * input.contributionPerPatient - rentalCost - input.additionalExpenses;
    if (net + 1e-6 >= input.employmentMonthlyValue) {
      return { appointments, rentalHours: Math.max(rentalHours, scheduledHours), rentalCost };
    }
  }
  return null;
}
