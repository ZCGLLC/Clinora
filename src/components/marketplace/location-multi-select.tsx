"use client";

import { useState } from "react";
import { MultiSelect, splitSelected } from "@/components/ui/multi-select";
import { keepLocationsForCities, locationOptionsForSelection } from "@/lib/demo/constants";

export function LocationMultiSelect({
  id,
  name,
  defaultValue = "",
  value,
  onChange,
  className,
}: {
  id?: string;
  name?: string;
  defaultValue?: string;
  value?: string[];
  onChange?: (next: string[]) => void;
  className?: string;
}) {
  const [internal, setInternal] = useState(() => splitSelected(defaultValue));
  const selected = value ?? internal;

  function commit(next: string[]) {
    const kept = keepLocationsForCities(next);
    if (value === undefined) setInternal(kept);
    onChange?.(kept);
  }

  return (
    <MultiSelect
      id={id}
      name={name}
      className={className}
      value={selected}
      onChange={commit}
      options={locationOptionsForSelection(selected)}
      placeholder="All cities"
    />
  );
}
