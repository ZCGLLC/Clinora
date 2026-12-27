import { describe, expect, it } from "vitest";
import { parseHourRanges, sessionWithinClinicHours, weeklyOfferedHours } from "@/lib/demo/hours";
import type { Clinic } from "@/types";

const clinic = {
  closures: ["2026-12-29"],
  operatingHours: {
    monday: "09:00-13:00,14:00-18:00",
    tuesday: "09:00-13:00,14:00-18:00",
    wednesday: "09:00-13:00,14:00-18:00",
    thursday: "09:00-13:00,14:00-18:00",
    friday: "09:00-13:00,14:00-18:00",
    saturday: "Closed",
    sunday: "Closed",
  },
} as unknown as Clinic;

describe("clinic hours", () => {
  it("keeps a lunch break and rejects a session that crosses it", () => {
    expect(parseHourRanges("09:00-13:00,14:00-18:00")).toHaveLength(2);
    expect(sessionWithinClinicHours(clinic, "2026-12-28T05:00:00.000Z", "2026-12-28T07:00:00.000Z").ok).toBe(true);
    expect(sessionWithinClinicHours(clinic, "2026-12-28T07:30:00.000Z", "2026-12-28T09:30:00.000Z").ok).toBe(false);
    expect(sessionWithinClinicHours(clinic, "2026-12-29T05:00:00.000Z", "2026-12-29T07:00:00.000Z").ok).toBe(false);
  });

  it("counts offered chair hours and reports zero without a percentage error", () => {
    const open = { ...clinic, closures: [] };
    const hours = weeklyOfferedHours(open, [{ available: true }, { available: true }], new Date("2026-12-28T00:00:00.000Z"));
    expect(hours).toBe(80);
    expect(weeklyOfferedHours({ ...clinic, operatingHours: { monday: "Closed" } } as unknown as Clinic, [{ available: true }])).toBe(0);
  });
});
