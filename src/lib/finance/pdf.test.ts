import { describe, expect, it } from "vitest";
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
    expect(text).toContain("CLINORA");
    expect(text).toContain("visiting");
    expect(text).toContain("Rs 67,500");
    expect(text).toContain("Visiting assignment income");
    expect(text).toContain("%%EOF");
    expect(text.includes("\u00a0")).toBe(false);
  });
});
