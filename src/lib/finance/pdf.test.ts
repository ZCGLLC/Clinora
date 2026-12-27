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
