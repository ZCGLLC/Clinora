"use client";

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { MultiSelect, splitSelected } from "@/components/ui/multi-select";
import { neighbourhoodsForCities, PAKISTAN_CITIES } from "@/lib/demo/constants";

export function ClinicLocationFilters({
  cityDefault,
  neighbourhoodDefault,
}: {
  cityDefault: string;
  neighbourhoodDefault: string;
}) {
  const [cities, setCities] = useState(() => splitSelected(cityDefault));
  const [neighbourhoods, setNeighbourhoods] = useState(() => splitSelected(neighbourhoodDefault));
  const areaOptions = neighbourhoodsForCities(cities);

  function updateCities(next: string[]) {
    const allowed = new Set(neighbourhoodsForCities(next));
    setCities(next);
    setNeighbourhoods((current) => current.filter((area) => allowed.has(area)));
  }

  return (
    <>
      <div>
        <Label htmlFor="city">City</Label>
        <MultiSelect
          id="city"
          name="city"
          value={cities}
          onChange={updateCities}
          options={PAKISTAN_CITIES}
          placeholder="All cities"
          className="mt-1.5"
        />
      </div>
      <div>
        <Label htmlFor="location">Neighbourhood</Label>
        <MultiSelect
          id="location"
          name="location"
          value={neighbourhoods.filter((area) => areaOptions.includes(area))}
          onChange={setNeighbourhoods}
          options={areaOptions}
          placeholder="Any neighbourhood"
          className="mt-1.5"
        />
      </div>
    </>
  );
}
