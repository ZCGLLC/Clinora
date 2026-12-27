import { describe, expect, it } from "vitest";
import { formatHours } from "@/lib/format";
import { formatDateTime, formatEventLabel } from "@/lib/utils";

describe("plural formatting", () => {
  it("uses singular hour for one hour", () => {
    expect(formatHours(1)).toBe("1 hour");
    expect(formatHours(2)).toBe("2 hours");
    expect(formatHours(1.5)).toBe("1.5 hours");
  });

  it("formats Pakistan time and readable event names", () => {
    expect(formatDateTime("2026-12-27T02:56:12.184Z")).toBe("27 Dec 2026, 7:56 am PKT");
    expect(formatEventLabel("funding_failed")).toBe("Payment failed");
    expect(formatEventLabel("cancellation_withdrawn")).toBe("Cancellation request withdrawn");
    expect(formatEventLabel("funded")).toBe("Deposit received");
    expect(formatEventLabel("cancellation_requested")).toBe("Cancellation requested");
  });
});
