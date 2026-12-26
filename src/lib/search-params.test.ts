import { describe, expect, it } from "vitest";
import {
  compareSelectionHref,
  normalizeSearchParams,
  parseCompareIds,
  searchParamsNeedCanonicalization,
} from "@/lib/search-params";

describe("comparison search params", () => {
  it("deduplicates repeated and comma-joined clinic identifiers", () => {
    expect(parseCompareIds(["clinic-19", "clinic-19,clinic-18"])).toEqual(["clinic-19", "clinic-18"]);
    expect(parseCompareIds("clinic-19,clinic-19,clinic-18,clinic-17,clinic-16")).toEqual([
      "clinic-19",
      "clinic-18",
      "clinic-17",
    ]);
  });

  it("keeps filters while writing one canonical compare value", () => {
    const normalized = normalizeSearchParams({
      location: "Islamabad,Lahore",
      compare: ["clinic-19", "clinic-19,clinic-18"],
    });
    expect(normalized).toEqual({
      location: "Islamabad,Lahore",
      compare: "clinic-19,clinic-18",
    });
    expect(
      searchParamsNeedCanonicalization(
        { location: "Islamabad,Lahore", compare: ["clinic-19", "clinic-19,clinic-18"] },
        normalized,
      ),
    ).toBe(true);
  });

  it("does not append a second compare parameter", () => {
    const href = compareSelectionHref(
      "/clinics",
      { location: "Islamabad,Lahore", compare: "clinic-19" },
      ["clinic-19", "clinic-18"],
    );
    expect(href).toBe("/clinics?location=Islamabad%2CLahore&compare=clinic-19%2Cclinic-18");
    expect(href.match(/compare=/g)?.length).toBe(1);
  });

  it("drops blank and malformed identifiers", () => {
    expect(parseCompareIds(" ,clinic-1,,clinic-1, ")).toEqual(["clinic-1"]);
    expect(parseCompareIds(undefined)).toEqual([]);
  });
});
