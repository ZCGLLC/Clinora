"use client";

import { useState } from "react";

export function PreferencePanel({
  role,
  initial,
}: {
  role: "clinic" | "practitioner";
  initial?: string;
}) {
  const options =
    role === "clinic"
      ? [
          ["location", "Location"],
          ["price", "Rental price"],
          ["equipment", "Equipment"],
          ["cleanliness", "Hygiene"],
          ["staff", "Staff support"],
          ["availability", "Availability"],
          ["reputation", "Overall reputation"],
          ["repeat", "Returning practitioner rate"],
        ]
      : [
          ["qualifications", "Relevant qualifications"],
          ["experience", "Procedure experience"],
          ["availability", "Availability"],
          ["location", "Location"],
          ["reputation", "Professional reputation"],
          ["reliability", "Reliability"],
          ["punctuality", "Punctuality"],
          ["compensation", "Compensation expectations"],
        ];
  const [selected, setSelected] = useState((initial || "").split(",").filter(Boolean));
  return (
    <details className="mt-4 rounded-2xl border border-[#E5EAE9] bg-white p-4" open={selected.length > 0}>
      <summary className="cursor-pointer font-medium text-[#102A36]">What matters most to you?</summary>
      <p className="mt-2 text-sm text-[#64748B]">
        Optional preferences reorder demonstration results with a transparent rules-based match. They do not rank clinical competence and they are not AI-generated.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map(([key, label]) => (
          <label key={key} className="flex items-center gap-2 rounded-full border border-[#E5EAE9] px-3 py-2 text-sm">
            <input
              type="checkbox"
              checked={selected.includes(key)}
              onChange={() =>
                setSelected((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]))
              }
            />
            {label}
          </label>
        ))}
      </div>
      <input type="hidden" name="priorities" value={selected.join(",")} />
    </details>
  );
}
