import { describe, expect, it } from "vitest";
import { bookingsOverlap } from "@/lib/demo/booking-conflicts";

describe("bookingsOverlap", () => {
  it("detects overlapping intervals", () => {
    expect(
      bookingsOverlap(
        "2030-01-01T10:00:00.000Z",
        "2030-01-01T14:00:00.000Z",
        "2030-01-01T13:00:00.000Z",
        "2030-01-01T15:00:00.000Z",
      ),
    ).toBe(true);
  });

  it("allows adjacent non-overlapping intervals", () => {
    expect(
      bookingsOverlap(
        "2030-01-01T10:00:00.000Z",
        "2030-01-01T12:00:00.000Z",
        "2030-01-01T12:00:00.000Z",
        "2030-01-01T14:00:00.000Z",
      ),
    ).toBe(false);
  });
});
