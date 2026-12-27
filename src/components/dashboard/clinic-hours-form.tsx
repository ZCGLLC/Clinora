"use client";

import { useState } from "react";
import { saveClinicHours } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

export function ClinicHoursForm({ clinicId, hours }: { clinicId: string; hours: Record<string, string> }) {
  const [message, setMessage] = useState("");
  return (
    <form
      className="mt-4 grid gap-2"
      action={async (formData) => {
        const next = Object.fromEntries(DAYS.map((day) => [day, String(formData.get(day) || "")]));
        const result = await saveClinicHours(clinicId, next);
        setMessage(result.success ? "Hours saved." : result.error || "Hours could not be saved.");
      }}
    >
      {DAYS.map((day) => (
        <label key={day} className="grid gap-1 text-sm capitalize">
          {day}
          <input name={day} defaultValue={hours[day] || "Closed"} className="rounded-lg border border-[#E5EAE9] px-3 py-2" />
        </label>
      ))}
      <p className="text-sm text-[#64748B]">Use 09:00-13:00,14:00-18:00 for a lunch break, or Closed. Exceptional closures are saved separately.</p>
      <Button type="submit">Save hours</Button>
      {message ? <p className="text-sm text-[#64748B]">{message}</p> : null}
    </form>
  );
}
