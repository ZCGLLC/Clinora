import { describe, expect, it } from "vitest";
import {
  effectiveOpportunityStatus,
  opportunityApplicationBlock,
  refreshDemoOpportunityDates,
} from "@/lib/opportunities/lifecycle";
import type { Opportunity, OpportunityApplication } from "@/types";

function opportunity(partial: Partial<Opportunity> = {}): Opportunity {
  return {
    id: "opp-1",
    clinicId: "clinic-1",
    title: "Visiting Endodontist Required",
    specialty: "Dentistry",
    procedureCategory: "Root canal treatment",
    requiredQualifications: ["BDS"],
    experienceYearsRequired: 4,
    startAt: "2026-12-25T05:00:00.000Z",
    endAt: "2026-12-25T07:00:00.000Z",
    durationHours: 2,
    compensation: 15000,
    equipmentProvided: ["Dental chair"],
    supportingStaff: ["Dental assistant"],
    applicationDeadline: "2026-12-24T13:00:00.000Z",
    description: "Demonstration assignment.",
    status: "open",
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    isDemo: true,
    ...partial,
  };
}

describe("opportunity lifecycle", () => {
  it("keeps an opportunity open before the Karachi deadline", () => {
    const now = new Date("2026-12-24T12:59:00.000Z");
    expect(effectiveOpportunityStatus(opportunity(), [], now)).toBe("open");
  });

  it("closes applications at the deadline and expires after the assignment starts", () => {
    expect(effectiveOpportunityStatus(opportunity(), [], new Date("2026-12-24T13:00:00.000Z"))).toBe("deadline_passed");
    expect(effectiveOpportunityStatus(opportunity(), [], new Date("2026-12-25T05:00:00.000Z"))).toBe("expired");
    expect(opportunityApplicationBlock(opportunity(), [], "prac-1", new Date("2026-12-25T06:00:00.000Z"))).toMatch(/started/);
  });

  it("uses midnight in Asia/Karachi as the date boundary", () => {
    const midnightKarachi = new Date("2026-12-24T19:00:00.000Z");
    expect(effectiveOpportunityStatus(opportunity(), [], midnightKarachi)).toBe("deadline_passed");
  });

  it("marks a filled assignment in progress and then completed", () => {
    const applications: OpportunityApplication[] = [
      {
        id: "app-1",
        opportunityId: "opp-1",
        practitionerId: "prac-1",
        coverMessage: "Available.",
        status: "accepted",
        createdAt: "2026-12-20T00:00:00.000Z",
        updatedAt: "2026-12-20T00:00:00.000Z",
      },
    ];
    expect(effectiveOpportunityStatus(opportunity({ status: "filled" }), applications, new Date("2026-12-25T06:00:00.000Z"))).toBe("in_progress");
    expect(effectiveOpportunityStatus(opportunity({ status: "filled" }), applications, new Date("2026-12-25T07:00:00.000Z"))).toBe("completed");
    expect(effectiveOpportunityStatus(opportunity(), applications, new Date("2026-12-24T12:00:00.000Z"))).toBe("open");
  });

  it("hides a reserved assignment from open applications", () => {
    const reserved = opportunity({ status: "reserved" });
    expect(effectiveOpportunityStatus(reserved, [], new Date("2026-12-24T12:00:00.000Z"))).toBe("reserved");
    expect(opportunityApplicationBlock(reserved, [], "prac-2", new Date("2026-12-24T12:00:00.000Z"))).toMatch(/reserved/);
  });

  it("rolls stale demo listings forward and leaves owner dates unchanged", () => {
    const demo = opportunity();
    const owned = opportunity({ id: "opp-owned", isDemo: false, startAt: "2026-12-20T05:00:00.000Z", endAt: "2026-12-20T07:00:00.000Z", applicationDeadline: "2026-12-19T13:00:00.000Z" });
    const changed = refreshDemoOpportunityDates([demo, owned], new Date("2026-12-26T08:00:00.000Z"));
    expect(changed).toBe(true);
    expect(new Date(demo.startAt).getTime()).toBeGreaterThan(new Date("2026-12-26T08:00:00.000Z").getTime());
    expect(owned.startAt).toBe("2026-12-20T05:00:00.000Z");
  });
});
