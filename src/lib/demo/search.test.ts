import { describe, expect, it } from "vitest";
import { createDemoSeed } from "@/data/demo-seed";
import { filterClinics, filterOpportunities } from "@/lib/demo/search";
import { keepLocationsForCities, neighbourhoodsForCities } from "@/lib/demo/constants";
import { lowestStartingPrice } from "@/lib/demo/pricing";
import { isClinicOpenOnDate, sessionWithinClinicHours } from "@/lib/demo/hours";
import { dateKeyInKarachi } from "@/lib/demo/hours";

describe("demonstration data quality", () => {
  const store = createDemoSeed();

  it("includes the required catalogue sizes", () => {
    expect(store.clinics.length).toBeGreaterThanOrEqual(15);
    expect(store.practitioners.length).toBeGreaterThanOrEqual(30);
    expect(store.opportunities.length).toBeGreaterThanOrEqual(20);
  });

  it("keeps Dental 7 starting price at the lowest resource", () => {
    const resources = store.resources.filter((resource) => resource.clinicId === "clinic-1");
    expect(lowestStartingPrice(resources)).toBe(3100);
  });

  it("does not repeat Malir Cantt in the street address", () => {
    const clinic = store.clinics.find((item) => item.id === "clinic-1");
    expect(clinic?.address.toLowerCase()).not.toContain("malir cantt");
  });

  it("keeps procedure experience within professional experience", () => {
    for (const practitioner of store.practitioners) {
      for (const procedure of practitioner.procedures) {
        expect(procedure.yearsExperience).toBeLessThanOrEqual(practitioner.yearsExperience);
      }
    }
  });

  it("schedules opportunities within clinic hours", () => {
    for (const opportunity of store.opportunities) {
      const clinic = store.clinics.find((item) => item.id === opportunity.clinicId);
      expect(clinic).toBeTruthy();
      expect(sessionWithinClinicHours(clinic!, opportunity.startAt, opportunity.endAt).ok).toBe(true);
    }
  });

  it("filters opportunities by location and date", () => {
    const target = store.opportunities.find((item) => item.clinicId === "clinic-1");
    expect(target).toBeTruthy();
    const date = dateKeyInKarachi(target!.startAt);
    const rows = filterOpportunities({
      opportunities: store.opportunities,
      clinics: store.clinics,
      params: { location: "Malir Cantt", specialty: "Dentistry", date },
    });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.clinic?.area === "Malir Cantt")).toBe(true);
    expect(rows.every((row) => dateKeyInKarachi(row.opportunity.startAt) === date)).toBe(true);
  });

  it("lists clinics in each major city", () => {
    for (const city of ["Karachi", "Islamabad", "Lahore", "Peshawar", "Quetta"]) {
      expect(store.clinics.some((clinic) => clinic.city === city && clinic.published)).toBe(true);
      const rows = filterClinics({
        clinics: store.clinics,
        resources: store.resources,
        bookings: store.bookings,
        params: { city },
      });
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.every((row) => row.clinic.city === city)).toBe(true);
    }
  });

  it("limits neighbourhood choices to the selected cities", () => {
    expect(neighbourhoodsForCities(["Lahore"])).toEqual(expect.arrayContaining(["Gulberg", "Johar Town"]));
    expect(neighbourhoodsForCities(["Lahore"])).not.toContain("Clifton");
    expect(neighbourhoodsForCities(["Lahore", "Quetta"])).toEqual(expect.arrayContaining(["Gulberg", "Jinnah Town"]));
    expect(neighbourhoodsForCities(["Lahore", "Quetta"])).not.toContain("Hayatabad");
    expect(keepLocationsForCities(["Lahore", "Clifton", "Gulberg"])).toEqual(["Lahore", "Gulberg"]);
  });

  it("matches any selected city or specialty", () => {
    const rows = filterClinics({
      clinics: store.clinics,
      resources: store.resources,
      bookings: store.bookings,
      params: { city: "Lahore,Quetta", specialty: "Dentistry,Dermatology" },
    });
    expect(rows.length).toBeGreaterThan(1);
    expect(rows.every((row) => row.clinic.city === "Lahore" || row.clinic.city === "Quetta")).toBe(true);
  });

  it("excludes closed Sundays from clinic date searches", () => {
    const clinic = store.clinics.find((item) => item.id === "clinic-1")!;
    let sunday = "";
    for (let i = 0; i < 14; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      const key = dateKeyInKarachi(date);
      const weekday = new Date(`${key}T12:00:00+05:00`).toLocaleDateString("en-US", {
        weekday: "long",
        timeZone: "Asia/Karachi",
      });
      if (weekday === "Sunday") {
        sunday = key;
        break;
      }
    }
    expect(sunday).toBeTruthy();
    expect(isClinicOpenOnDate(clinic, sunday)).toBe(false);
    const rows = filterClinics({
      clinics: store.clinics,
      resources: store.resources,
      bookings: store.bookings,
      params: { location: "Malir Cantt", specialty: "Dentistry", date: sunday },
    });
    expect(rows.find((row) => row.clinic.id === "clinic-1")).toBeUndefined();
  });
});
