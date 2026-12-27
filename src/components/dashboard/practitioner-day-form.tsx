"use client";

import { useState } from "react";
import { savePractitionerDay } from "@/lib/actions/marketplace";
import { Button } from "@/components/ui/button";

export function PractitionerDayForm({ day, start, end }: { day: string; start: string; end: string }) {
  const [message, setMessage] = useState("");
  return (
    <form
      className="mt-3 grid gap-2"
      action={async (formData) => {
        const result = await savePractitionerDay(day, String(formData.get("start") || ""), String(formData.get("end") || ""));
        setMessage(result.success ? "Availability saved." : result.error || "Availability could not be saved.");
      }}
    >
      <input name="start" type="time" defaultValue={start} className="rounded-lg border border-[#E5EAE9] px-2 py-1" />
      <input name="end" type="time" defaultValue={end} className="rounded-lg border border-[#E5EAE9] px-2 py-1" />
      <Button type="submit" size="sm">Save</Button>
      {message ? <p className="text-xs text-[#64748B]">{message}</p> : null}
    </form>
  );
}
