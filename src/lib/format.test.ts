import { describe, expect, it } from "vitest";
import { formatHours } from "@/lib/format";

describe("plural formatting", () => {
  it("uses singular hour for one hour", () => {
    expect(formatHours(1)).toBe("1 hour");
    expect(formatHours(2)).toBe("2 hours");
    expect(formatHours(1.5)).toBe("1.5 hours");
  });
});
