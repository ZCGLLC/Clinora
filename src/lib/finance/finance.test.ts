import { describe, expect, it } from "vitest";
import { calculateClinic, defaultClinicInput } from "@/lib/finance/clinic";
import { compareEmployment, defaultEmploymentInput } from "@/lib/finance/employment";
import { compareOwnership, defaultOwnershipInput } from "@/lib/finance/ownership";
import {
  calculatePractitioner,
  defaultPractitionerInput,
} from "@/lib/finance/practitioner";
import { calculateVisiting, defaultVisitingInput } from "@/lib/finance/visiting";
import { formatMoney, readNumber } from "@/lib/finance/numbers";
import { clinicInsights } from "@/lib/finance/insights";

describe("clinic revenue", () => {
  it("matches the clinic owner base case", () => {
    const input = defaultClinicInput();
    input.spaceCount = 2;
    input.commissionPercent = 0;
    const result = calculateClinic(input);
    expect(result).not.toBeNull();
    expect(result?.availableHours).toBe(200);
    expect(result?.bookedHours).toBe(100);
    expect(result?.grossMonthlyRevenue).toBe(300000);
    expect(result?.annualGrossRevenue).toBe(3600000);
    expect(result?.maximumMonthlyRevenue).toBe(600000);
  });

  it("matches the three-space clinic baseline before and after the recipient fee", () => {
    const input = defaultClinicInput();
    expect(input.spaceCount).toBe(3);
    input.hoursPerDay = 4;
    input.daysPerMonth = 25;
    input.hourlyRate = 3000;
    input.occupancyPercent = 50;
    input.commissionPercent = 0;
    const gross = calculateClinic(input);
    expect(gross?.grossMonthlyRevenue).toBe(450000);
    expect(gross?.annualGrossRevenue).toBe(5400000);
    input.commissionPercent = 5;
    const net = calculateClinic(input);
    expect(net?.commission).toBe(22500);
    expect(net?.netMonthlyContribution).toBe(427500);
    expect(net?.availableHours).toBe(300);
    expect(net?.bookedHours).toBe(150);
    expect(net?.unbookedHours).toBe(150);
    expect(net?.annualNetContribution).toBe(5130000);
  });

  it("matches the clinic owner expense case", () => {
    const input = defaultClinicInput();
    input.spaceCount = 2;
    input.commissionPercent = 10;
    input.expenses.other = 50000;
    const result = calculateClinic(input);
    expect(result?.grossMonthlyRevenue).toBe(300000);
    expect(result?.commission).toBe(30000);
    expect(result?.netMonthlyContribution).toBe(220000);
    expect(result?.annualNetContribution).toBe(2640000);
  });

  it("matches maximum occupancy", () => {
    const input = defaultClinicInput();
    input.spaceCount = 2;
    input.commissionPercent = 0;
    input.occupancyPercent = 100;
    const result = calculateClinic(input);
    expect(result?.grossMonthlyRevenue).toBe(600000);
    expect(result?.annualGrossRevenue).toBe(7200000);
  });

  it("matches zero occupancy with expenses", () => {
    const input = defaultClinicInput();
    input.occupancyPercent = 0;
    input.expenses.other = 25000;
    const result = calculateClinic(input);
    expect(result?.grossMonthlyRevenue).toBe(0);
    expect(result?.netMonthlyContribution).toBe(-25000);
    expect(formatMoney(result?.netMonthlyContribution ?? 0)).toBe("Negative Rs 25,000");
  });

  it("sums multiple rental spaces", () => {
    const input = defaultClinicInput();
    input.multiSpace = true;
    input.rentalSpaces = [
      {
        id: "a",
        name: "Dental Chair A",
        type: "Dental Chair",
        hourlyRate: 3500,
        hoursPerDay: 4,
        daysPerMonth: 25,
        occupancyPercent: 60,
      },
      {
        id: "b",
        name: "Dental Chair B",
        type: "Dental Chair",
        hourlyRate: 3000,
        hoursPerDay: 6,
        daysPerMonth: 25,
        occupancyPercent: 50,
      },
      {
        id: "c",
        name: "Consultation Room",
        type: "Consultation Room",
        hourlyRate: 2000,
        hoursPerDay: 5,
        daysPerMonth: 20,
        occupancyPercent: 70,
      },
    ];
    const result = calculateClinic(input);
    expect(result?.spaces[0]?.grossMonthlyRevenue).toBe(210000);
    expect(result?.spaces[1]?.grossMonthlyRevenue).toBe(225000);
    expect(result?.spaces[2]?.grossMonthlyRevenue).toBe(140000);
    expect(result?.grossMonthlyRevenue).toBe(575000);
    expect(result?.annualGrossRevenue).toBe(6900000);
  });

  it("explains break-even above full occupancy", () => {
    const input = defaultClinicInput();
    input.spaceCount = 2;
    input.expenses.other = 700000;
    const result = calculateClinic(input);
    expect(result?.breakEvenOccupancy).toBeGreaterThan(100);
    expect(result?.breakEvenNote).toContain("exceed the earning potential");
  });

  it("rejects invalid clinic inputs", () => {
    const input = defaultClinicInput();
    input.hoursPerDay = 30;
    expect(calculateClinic(input)).toBeNull();
    expect(readNumber("", 1, 24)).toBeNull();
    expect(readNumber("3.5", 1, 24)).toBe(3.5);
  });
});

describe("practitioner earnings", () => {
  it("matches the independent practitioner case", () => {
    const result = calculatePractitioner(defaultPractitionerInput());
    expect(result?.monthlyPatients).toBe(100);
    expect(result?.grossMonthlyRevenue).toBe(800000);
    expect(result?.rentalExpenses).toBe(240000);
    expect(result?.materialExpenses).toBe(60000);
    expect(result?.rentalExpenses).toBe(240000);
    expect(result?.serviceFee).toBe(12000);
    expect(result?.netMonthlyEarnings).toBe(488000);
    expect(result?.annualEarnings).toBe(5856000);
    const higher = calculatePractitioner({ ...defaultPractitionerInput(), revenuePerPatient: 9000 });
    expect(higher?.netMonthlyEarnings).toBe(588000);
    expect(higher?.serviceFee).toBe(12000);
    expect(result?.breakEvenMonthlyPatients).toBe(35);
    expect(result?.earningsMargin).toBe(61);
  });

  it("keeps rental cost when patient volume is zero", () => {
    const input = defaultPractitionerInput();
    input.patientsPerDay = 0;
    const result = calculatePractitioner(input);
    expect(result?.grossMonthlyRevenue).toBe(0);
    expect(result?.rentalExpenses).toBe(240000);
    expect(result?.serviceFee).toBe(12000);
    expect(result?.netMonthlyEarnings).toBe(-252000);
    expect(result?.earningsMargin).toBeNull();
  });

  it("keeps average-mode laboratory expenses separate from other costs", () => {
    const input = defaultPractitionerInput();
    input.expenses.laboratory = 8000;
    input.expenses.assistant = 2000;
    const result = calculatePractitioner(input);
    expect(result?.laboratoryExpenses).toBe(8000);
    expect(result?.additionalExpenses).toBe(2000);
    expect(result?.serviceFee).toBe((result?.rentalExpenses || 0) * 0.05);
    expect(result?.totalExpenses).toBe((result?.rentalExpenses || 0) + (result?.materialExpenses || 0) + 8000 + 2000 + (result?.serviceFee || 0));
  });

  it("charges the practitioner fee on clinic rental only", () => {
    const input = defaultPractitionerInput();
    input.serviceFeePercent = 5;
    const result = calculatePractitioner(input);
    expect(result?.grossMonthlyRevenue).toBe(800000);
    expect(result?.serviceFee).toBe(12000);
    expect(result?.serviceFee).not.toBe(40000);
    input.serviceFeePercent = 0;
    const withoutFee = calculatePractitioner(input);
    expect(withoutFee?.serviceFee).toBe(0);
    expect(withoutFee?.netMonthlyEarnings).toBe(500000);
  });

  it("does not mix procedure revenue with average patient revenue", () => {
    const input = defaultPractitionerInput();
    input.calculationMode = "procedure";
    input.procedures = [
      {
        id: "p1",
        name: "Consultation",
        count: 10,
        revenue: 3000,
        materialCost: 200,
        laboratoryCost: 0,
        minutes: 20,
      },
    ];
    const result = calculatePractitioner(input);
    expect(result?.grossMonthlyRevenue).toBe(30000);
    expect(result?.monthlyPatients).toBe(10);
  });

  it("keeps materials and laboratory expenses separate", () => {
    const input = defaultPractitionerInput();
    input.calculationMode = "procedure";
    input.procedures = [
      { id: "p1", name: "Crown", count: 2, revenue: 20000, materialCost: 3000, laboratoryCost: 4000, minutes: 60 },
    ];
    const result = calculatePractitioner(input);
    expect(result?.materialExpenses).toBe(6000);
    expect(result?.laboratoryExpenses).toBe(8000);
    expect(result?.totalExpenses).toBe(
      (result?.rentalExpenses || 0) + 6000 + 8000 + (result?.serviceFee || 0) + (result?.additionalExpenses || 0),
    );
  });
});

describe("employment, ownership, and visiting", () => {
  it("matches the employment comparison", () => {
    const practiceInput = defaultPractitionerInput();
    practiceInput.serviceFeePercent = 0;
    const practice = calculatePractitioner(practiceInput);
    const comparison = compareEmployment(
      defaultEmploymentInput(),
      practice!,
      20,
    );
    expect(comparison?.independentMonthly).toBe(500000);
    expect(comparison?.employmentMonthlyValue).toBe(150000);
    expect(comparison?.monthlyDifference).toBe(350000);
    expect(comparison?.annualDifference).toBe(4200000);
    expect(comparison?.requiredMonthlyPatients).toBe(53);
  });

  it("matches the visiting specialist example", () => {
    const visiting = defaultVisitingInput();
    expect(visiting.assignmentsPerMonth).toBe(5);
    visiting.assignmentsPerMonth = 10;
    visiting.platformFeePercent = 0;
    const result = calculateVisiting(visiting);
    expect(result?.monthlyGross).toBe(150000);
    expect(result?.monthlyExpenses).toBe(15000);
    expect(result?.monthlyNet).toBe(135000);
    expect(result?.annualNet).toBe(1620000);
  });

  it("matches the visiting specialist product test", () => {
    const result = calculateVisiting({
      ...defaultVisitingInput(),
      assignmentsPerMonth: 5,
      compensationPerAssignment: 15000,
      transportPerAssignment: 1000,
      otherPerAssignment: 500,
      materialsPerAssignment: 0,
      platformFeePercent: 0,
    });
    expect(result?.monthlyGross).toBe(75000);
    expect(result?.monthlyTransport).toBe(5000);
    expect(result?.monthlyOther).toBe(2500);
    expect(result?.monthlyExpenses).toBe(7500);
    expect(result?.monthlyNet).toBe(67500);
    expect(result?.annualNet).toBe(810000);
    const withFee = calculateVisiting({
      ...defaultVisitingInput(),
      assignmentsPerMonth: 5,
      compensationPerAssignment: 15000,
      transportPerAssignment: 1000,
      otherPerAssignment: 500,
      materialsPerAssignment: 0,
      platformFeePercent: 5,
    });
    expect(withFee?.monthlyPlatformFee).toBe(3750);
    expect(withFee?.monthlyExpenses).toBe(7500);
    expect(withFee?.monthlyNet).toBe(63750);
    expect(withFee?.annualNet).toBe(765000);
    expect(withFee?.expensesPerAssignment).toBe(1500);
    expect((withFee?.expensesPerAssignment || 0) + (withFee!.monthlyPlatformFee / 5)).toBe(2250);
    expect(withFee?.netPerAssignment).toBe(12750);
  });

  it("uses one employment target after extra rental time", () => {
    const practiceInput = defaultPractitionerInput();
    practiceInput.patientsPerDay = 6;
    practiceInput.rentalHoursPerDay = 4;
    practiceInput.workingDays = 20;
    practiceInput.appointmentMinutes = 40;
    practiceInput.revenuePerPatient = 8000;
    practiceInput.materialCostPerPatient = 600;
    practiceInput.hourlyRate = 3000;
    practiceInput.serviceFeePercent = 0;
    const practice = calculatePractitioner(practiceInput)!;
    const comparison = compareEmployment(
      { ...defaultEmploymentInput(), monthlySalary: 700000 },
      practice,
      20,
      { rentalHoursPerDay: 4, workingDays: 20, appointmentMinutes: 40, hourlyRate: 3000 },
    );
    expect(comparison?.requiredMonthlyPatients).toBe(128);
    expect(comparison?.finalRequiredMonthlyPatients).toBe(130);
    expect(comparison?.finalRentalHours).toBeCloseTo(86 + 40 / 60, 5);
    expect(comparison?.finalRentalCost).toBe(260000);
    expect(comparison?.matchNote).toContain("130");
    expect(comparison?.matchNote).toContain("6 hours and 40 minutes extra");
    expect(comparison?.matchNote).toContain("20,000 extra rent");
    expect(comparison?.additionalRentalCost).toBe(20000);
    expect(129 * 7400 - 86 * 3000).toBe(696600);
    expect(130 * 7400 - (130 * 40 / 60) * 3000).toBe(702000);
  });

  it("adds the practitioner payer fee to extra rental time", () => {
    const practiceInput = defaultPractitionerInput();
    practiceInput.patientsPerDay = 6;
    practiceInput.rentalHoursPerDay = 4;
    practiceInput.workingDays = 20;
    practiceInput.appointmentMinutes = 40;
    practiceInput.revenuePerPatient = 8000;
    practiceInput.materialCostPerPatient = 600;
    practiceInput.hourlyRate = 3000;
    practiceInput.serviceFeePercent = 5;
    const practice = calculatePractitioner(practiceInput)!;
    const comparison = compareEmployment(
      { ...defaultEmploymentInput(), monthlySalary: 700000 },
      practice,
      20,
      { rentalHoursPerDay: 4, workingDays: 20, appointmentMinutes: 40, hourlyRate: 3000, payerFeePercent: 5 },
    );
    expect(practice.serviceFee).toBe(12000);
    expect(comparison?.additionalRentalCost).toBeGreaterThan(20000);
  });

  it("warns when employment matching exceeds appointment capacity", () => {
    const practiceInput = defaultPractitionerInput();
    practiceInput.rentalHoursPerDay = 4;
    practiceInput.workingDays = 20;
    practiceInput.appointmentMinutes = 40;
    practiceInput.serviceFeePercent = 0;
    const practice = calculatePractitioner(practiceInput)!;
    const comparison = compareEmployment(
      { ...defaultEmploymentInput(), monthlySalary: 900000 },
      practice,
      20,
      { rentalHoursPerDay: 4, workingDays: 20, appointmentMinutes: 40, hourlyRate: 3000 },
    );
    expect(comparison?.maxMonthlyAppointments).toBe(120);
    expect(comparison?.capacityWarning).toContain("120 appointments");
    expect(comparison?.additionalRentalHours).toBeGreaterThan(0);
  });

  it("compares renting and owning without inventing a crossover claim", () => {
    const result = compareOwnership(defaultOwnershipInput());
    expect(result).not.toBeNull();
    expect(result!.owningInitialCapital).toBeGreaterThan(result!.rentingInitialCapital);
    expect(result!.series).toHaveLength(61);
    expect(result!.crossoverNote.length).toBeGreaterThan(10);
  });

  it("builds insights from calculated values", () => {
    const input = defaultClinicInput();
    input.spaceCount = 2;
    const result = calculateClinic(input)!;
    const insights = clinicInsights(input, result);
    expect(insights[0]?.text).toContain("300,000");
    expect(insights.some((insight) => insight.text.includes("NaN"))).toBe(false);
  });
});
