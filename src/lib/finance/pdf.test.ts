import { describe, expect, it } from "vitest";
import { calculateClinic, defaultClinicInput } from "@/lib/finance/clinic";
import { calculatePractitioner, defaultPractitionerInput } from "@/lib/finance/practitioner";
import { calculateVisiting, defaultVisitingInput } from "@/lib/finance/visiting";
import { formatPercent } from "@/lib/finance/numbers";
import { buildFinancialPdf, moneyLine } from "@/lib/finance/pdf";

describe("financial PDF", () => {
  it("writes a downloadable PDF with branding, mode, and chart pages", async () => {
    const blob = buildFinancialPdf({
      title: "Financial report",
      role: "Practitioner",
      mode: "visiting",
      generatedAt: "22 Dec 2026",
      sections: [
        { heading: "Projections", lines: [moneyLine("Monthly net", 67500)] },
      ],
      charts: [{ title: "Visiting assignment income", rows: [{ label: "Current", value: 67500 }] }],
      disclaimer: "Demonstration figures only.",
    });
    const text = await blob.text();
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text).toContain("CLINOVA");
    expect(text).toContain("visiting");
    expect(text).toContain("Rs 67,500");
    expect(text).toContain("Visiting assignment income");
    expect(text).toContain("%%EOF");
    expect(text.includes("\u00a0")).toBe(false);
    expect((text.match(/\/Type \/Page /g) || []).length).toBeLessThanOrEqual(3);
  });

  it("keeps the standard clinic export within three pages", async () => {
    const clinic = calculateClinic(defaultClinicInput())!;
    const blob = buildFinancialPdf({
      title: "Financial Report",
      role: "Clinic owner",
      mode: "Clinic rental revenue",
      generatedAt: "27 Dec 2026, 11:08 am PKT",
      sections: [
        { heading: "Assumptions", lines: ["Occupancy: 50%", "Hours per day: 4", "Days per month: 25", "Hourly rental: Rs 3,000", "Rental spaces: 3", "Clinova recipient fee: 5% of rental revenue"] },
        { heading: "Monthly And Annual Projections", lines: ["Gross monthly revenue: Rs 450,000", "Net monthly contribution: Rs 427,500", "Annual gross revenue: Rs 5,400,000", "Annual net contribution: Rs 5,130,000"] },
        { heading: "Expense Breakdown", lines: ["Commission: Rs 22,500", "Operating expenses: Rs 0", "Total expenses: Rs 22,500", "Remaining earnings: Rs 427,500"] },
        { heading: "Break-Even Analysis", lines: ["Break-even occupancy: 0%", "No additional operating expenses are entered."] },
        { heading: "Scenario Comparison", lines: ["Conservative: Rs 213,750", "Moderate: Rs 427,500", "High Utilization: Rs 726,750"] },
        { heading: "Capacity Warnings", lines: ["Clinic projections use the entered hours and occupancy."] },
        { heading: "Financial Insights", lines: ["Three spaces at 50% occupancy produce the baseline gross."] },
      ],
      charts: [
        { title: "Occupancy Vs Revenue", rows: [{ label: "Occupancy percent", value: 50 }, { label: "Gross monthly revenue", value: clinic.grossMonthlyRevenue }] },
        { title: "Gross Vs Net Revenue", rows: [{ label: "Gross monthly revenue", value: clinic.grossMonthlyRevenue }, { label: "Net monthly contribution", value: clinic.netMonthlyContribution }] },
        { title: "Monthly And Annual Projections", rows: [{ label: "Monthly gross", value: clinic.grossMonthlyRevenue }, { label: "Annual gross", value: clinic.annualGrossRevenue }] },
        { title: "Expense Breakdown", rows: [{ label: "Commission", value: clinic.commission }, { label: "Operating expenses", value: 0 }] },
        { title: "Break-Even Occupancy", rows: [{ label: "Current occupancy percent", value: 50 }, { label: "Break-even occupancy percent", value: 0 }] },
        { title: "Revenue By Rental Space", rows: [{ label: "Dental Chair", value: clinic.grossMonthlyRevenue }] },
      ],
      disclaimer: "Demonstration figures only.",
    });
    const text = await blob.text();
    expect((text.match(/\/Type \/Page /g) || []).length).toBeLessThanOrEqual(3);
    expect(text).toContain("Rs 450,000");
  });

  it("exports the clinic, visiting, and rental-fee baselines as readable text", async () => {
    const clinic = calculateClinic(defaultClinicInput())!;
    const visiting = calculateVisiting(defaultVisitingInput())!;
    const practice = calculatePractitioner(defaultPractitionerInput())!;
    const blob = buildFinancialPdf({
      title: "Financial report",
      role: "Clinic owner",
      mode: "clinic",
      generatedAt: "26 Dec 2026",
      sections: [
        {
          heading: "Assumptions",
          lines: [
            `Occupancy: ${formatPercent(50)}`,
            moneyLine("Hourly rental", 3000),
            "Rental spaces: 3",
          ],
        },
        {
          heading: "Clinic",
          lines: [
            moneyLine("Gross monthly revenue", clinic.grossMonthlyRevenue),
            moneyLine("Clinova recipient fee", clinic.commission),
            moneyLine("Net monthly contribution", clinic.netMonthlyContribution),
            moneyLine("Annual gross revenue", clinic.annualGrossRevenue),
          ],
        },
        {
          heading: "Visiting",
          lines: [
            moneyLine("Monthly gross", visiting.monthlyGross),
            moneyLine("Other expenses", visiting.monthlyOther),
            moneyLine("Monthly net before Clinova fees", visiting.monthlyGross - visiting.monthlyExpenses),
            moneyLine("Monthly Clinova recipient fee", visiting.monthlyPlatformFee),
            moneyLine("Monthly net", visiting.monthlyNet),
          ],
        },
        {
          heading: "Practitioner rental fee",
          lines: [
            moneyLine("Clinic rental", practice.rentalExpenses),
            moneyLine("Clinova fee on clinic rental", practice.serviceFee),
          ],
        },
      ],
      charts: [{ title: "Occupancy Vs Revenue", rows: [{ label: "Occupancy percent", value: 50 }, { label: "Gross monthly revenue", value: clinic.grossMonthlyRevenue }] }],
      disclaimer: "Demonstration figures only.",
    });
    const text = await blob.text();
    expect(text).toContain("Occupancy: 50%");
    expect(text).toContain("Occupancy percent: 50%");
    expect(text).toContain("Rental spaces: 3");
    expect(text).toContain("Rs 3,000");
    expect(text).toContain("Rs 450,000");
    expect(text).toContain("Rs 22,500");
    expect(text).toContain("Rs 427,500");
    expect(text).toContain("Rs 5,400,000");
    expect(text).toContain("Rs 75,000");
    expect(text).toContain("Rs 2,500");
    expect(text).toContain("Rs 67,500");
    expect(text).toContain("Rs 3,750");
    expect(text).toContain("Rs 63,750");
    expect(text).toContain("Rs 240,000");
    expect(text).toContain("Rs 12,000");
    expect(text).not.toContain("Rs 50");
    expect(text).not.toContain("Occupancy percent: Rs");
  });
});
